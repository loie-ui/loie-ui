// Serve the installed consumer under a subpath. No website, external assets,
// credentials or published directory are needed for these checks.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createConnection } from 'node:net'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const host = '127.0.0.1'
const base = '/desk/'
const packPath = (entry) => base + 'character-packs/' + entry.fingerprint + '.aur'

function portOpen(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host, port })
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })
}

export async function checkWardrobeDirectory(cwd) {
  const { pet, color, changed } = await import(pathToFileURL(join(cwd, 'directory-fixture.mjs')).href)
  const script = await readFile(join(cwd, 'public/DirectoryApp.js'))
  const style = await readFile(join(cwd, 'public/DirectoryApp.css'))
  const requests = []
  const errors = []
  let policy = { entries: [pet.entry, color.entry], revoked: [] }
  let behavior = 'normal'
  let pending
  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    const path = new URL(req.url, 'http://localhost').pathname
    if (req.method === 'GET' && path === base) {
      const snapshot = JSON.stringify(policy).replaceAll('<', '\\u003c')
      res.setHeader('Content-Type', 'text/html;charset=utf-8')
      return res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
        <link rel="icon" href="data:,"><link rel="stylesheet" href="DirectoryApp.css">
        <div id="root"></div><script type="application/json" id="catalog">${snapshot}</script>
        <script src="DirectoryApp.js"></script>`)
    }
    if (req.method === 'GET' && path === base + 'DirectoryApp.js')
      return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(script)
    if (req.method === 'GET' && path === base + 'DirectoryApp.css')
      return res.writeHead(200, { 'Content-Type': 'text/css' }).end(style)
    const pack = [pet, color].find(({ entry }) => packPath(entry) === path)
    if (!pack || req.method !== 'GET') {
      errors.push('Unexpected route ' + path)
      return res.writeHead(404).end()
    }
    requests.push({ url: req.url, cookie: req.headers.cookie, referer: req.headers.referer })
    res.setHeader('Content-Type', 'application/octet-stream')
    res.setHeader('Content-Length', pack.file.length)
    if (behavior === 'hold') {
      pending = res
      res.write(pack.file.subarray(0, 32))
      return
    }
    res.end(behavior === 'changed' ? changed.file : pack.file)
  })

  const executablePath = process.env.AU_HEADLESS_SHELL
  if (executablePath)
    assert.match(basename(executablePath), /^(chrome-headless-shell|headless_shell)(\.exe)?$/)
  const profile = await mkdtemp(join(tmpdir(), 'loie-wardrobe-directory-'))
  const owned = () =>
    process.platform === 'win32'
      ? []
      : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
          .split('\n')
          .filter((line) => line.includes('--user-data-dir=' + profile))
          .map((line) => Number.parseInt(line.trim()))
  let context, port
  try {
    server.listen(0, host)
    await once(server, 'listening')
    port = server.address().port
    const origin = 'http://' + host + ':' + port
    const url = origin + base + '?local=private-marker'
    context = await chromium.launchPersistentContext(profile, {
      executablePath,
      headless: true,
      serviceWorkers: 'block',
      viewport: { width: 1024, height: 800 },
    })
    console.log('Directory consumer', new Date().toISOString(), process.pid, profile, owned(), port)
    await context.route('**/*', (route) => {
      if (new URL(route.request().url()).origin === origin) return route.continue()
      errors.push('Unexpected cross-origin request')
      return route.abort()
    })
    const page = context.pages()[0]
    page.setDefaultTimeout(5500)
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (line) => {
      if (line.type() === 'error') errors.push(line.text())
    })
    const button = (name) => page.getByRole('button', { name, exact: true })
    const choice = (name) => page.getByRole('radio', { name, exact: true })
    const open = async (count, english = false) => {
      await button(english ? 'Open packs' : '换装').click()
      await page
        .getByRole('heading', { name: (english ? 'Installed' : '已安装') + ' · ' + count, exact: true })
        .waitFor()
    }
    const search = page.getByRole('searchbox')
    const rows = page.locator('.wardrobe-directory-item')
    const preview = page.locator('.wardrobe-try')
    const trigger = (pack, english = false) =>
      button((english ? 'Preview ' : '预览 ') + pack.entry.name[english ? 1 : 0] + ' · ' + pack.entry.key)
    const draft = page.locator('#draft')
    const text = 'Unsent note 42'
    const verifyDraft = async (original) => {
      assert.equal(await draft.inputValue(), text)
      assert.ok(await draft.evaluate((el, old) => el === old, original), 'Draft was remounted')
    }
    const neutral = async () => {
      await page.locator('#workspace[data-theme=neutral]').waitFor()
      assert.equal(await page.locator('#pet').count(), 0)
    }
    const active = async () => {
      const root = page.locator('#workspace[data-theme="external--example--forest"]')
      await root.waitFor()
      assert.equal(
        await root.evaluate((el) => getComputedStyle(el).getPropertyValue('--au-primary').trim()),
        pet.ink,
      )
      await page.waitForFunction(() => {
        const el = document.querySelector('#pet canvas')
        if (el?.width !== 2 || el.height !== 2 || !el.getBoundingClientRect().width) return false
        return el.getContext('2d').getImageData(0, 0, 1, 1).data.join() === '30,78,112,255'
      })
    }

    await page.goto(url)
    await page.evaluate(() => {
      document.cookie = 'marker=fixture; SameSite=Strict; Path=/'
    })
    assert.ok(await page.evaluate(() => document.cookie.includes('marker=fixture')))
    await draft.fill(text)
    const original = await draft.elementHandle()
    await open(0)
    await choice('精选目录').click()
    assert.equal(await rows.count(), 2)
    for (const [query, entry] of [
      ['松', pet],
      ['  PINE GROVE ', pet],
      ['ＥＶＥＮＩＮＧ', color],
      ['example/sunset', color],
    ]) {
      await search.fill(query)
      assert.equal(await rows.count(), 1)
      await trigger(entry).waitFor()
    }
    await search.fill('no matching record')
    await page.getByText('没有找到匹配的角色包。').waitFor()
    assert.equal(await rows.count(), 0)
    await search.fill('松')
    await search.press('Enter')
    assert.equal(requests.length, 0)
    await neutral()

    behavior = 'hold'
    const response = page.waitForResponse(origin + packPath(pet.entry))
    await trigger(pet).click()
    await response
    assert.ok(pending)
    assert.ok(await trigger(pet).isDisabled())
    await Promise.all([
      once(pending, 'close', { signal: AbortSignal.timeout(4500) }),
      button('取消读取').click(),
    ])
    assert.equal(pending.writableEnded, false)
    assert.equal(await preview.count(), 0)
    assert.ok(await trigger(pet).isEnabled())
    await verifyDraft(original)
    await neutral()
    behavior = 'normal'
    await trigger(pet).click()
    await preview.waitFor()
    await preview.getByText(/文件与本站目录中的版本和指纹一致/).waitFor()
    await preview.getByText(/来源与授权未经认证/).waitFor()
    await preview.locator('summary').click()
    await preview.getByText('SHA-256 ' + pet.entry.fingerprint, { exact: true }).waitFor()
    await choice('在此浏览器保留').check()
    await button('取消预览').click()
    await trigger(pet).waitFor()
    assert.ok(await trigger(pet).evaluate((el) => el === document.activeElement))
    assert.equal(await search.inputValue(), '松')
    assert.deepEqual(await page.evaluate(() => indexedDB.databases()), [])
    await neutral()
    await verifyDraft(original)
    console.log('PASS local bilingual search, no prefetch, cancelled stream and preview, draft and focus')

    await page.keyboard.press('Escape')
    await button('English').click()
    await page.setViewportSize({ width: 375, height: 812 })
    await open(0, true)
    await choice('Catalog').click()
    await trigger(pet, true).click()
    await preview.waitFor()
    assert.ok(await choice('This session only').isChecked())
    await neutral()
    await choice('Keep on this browser').check()
    await button('Install and apply').click()
    await active()
    await verifyDraft(original)
    await open(1, true)
    await choice('Catalog').click()
    behavior = 'changed'
    await trigger(color, true).click()
    await page.getByRole('alert').filter({ hasText: 'Your look is unchanged' }).waitFor()
    assert.equal(await preview.count(), 0)
    assert.equal(await button('Install and apply').count(), 0)
    await active()
    await verifyDraft(original)
    await page.keyboard.press('Escape')
    behavior = 'normal'
    await page.reload()
    await active()
    assert.equal(requests.length, 4)
    console.log('PASS confirmed installation, same-size valid substitution rejected and cached reload')

    // A pinned link only selects a row. Simulate the next reviewed host build
    // withdrawing that digest, including from the previously saved collection.
    await page.goto(url + '&version=next#' + pet.entry.fingerprint)
    await active()
    await open(1)
    await trigger(pet).waitFor()
    assert.equal(await rows.count(), 1)
    await button('浏览全部角色包').click()
    assert.equal(await rows.count(), 2)
    policy = { entries: [color.entry], revoked: [pet.entry.fingerprint] }
    await page.reload()
    await open(0)
    await page.getByText('这个版本不在当前目录中。').waitFor()
    await button('清除不可用包').waitFor()
    await neutral()
    await button('浏览全部角色包').click()
    await trigger(color).waitFor()
    assert.equal(await trigger(pet).count(), 0)
    await choice('本地试用').click()
    await page.locator('input[type=file]').setInputFiles({
      name: 'withdrawn.aur',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from(pet.file),
    })
    await page.getByRole('alert').filter({ hasText: '此版本已被停用' }).waitFor()
    await neutral()
    assert.equal(await preview.count(), 0)
    assert.deepEqual(
      requests,
      [pet, pet, pet, color].map(({ entry }) => ({
        url: packPath(entry),
        cookie: undefined,
        referer: undefined,
      })),
    )
    assert.deepEqual(errors, [])
    console.log(
      'PASS linked edition, withdrawal on reload and local reimport, exact same-origin requests without credentials',
    )
  } finally {
    try {
      await context?.close()
    } finally {
      if (server.listening) {
        const stopped = once(server, 'close')
        server.close()
        server.closeAllConnections()
        await stopped
      }
      const cleanup = []
      for (const wait of [250, 520]) {
        await pause(wait)
        cleanup.push({ pids: owned(), listening: port ? await portOpen(port) : false })
      }
      if (!cleanup.at(-1).pids.length) await rm(profile, { recursive: true, force: true })
      console.log('Directory cleanup', cleanup)
      assert.deepEqual(cleanup, Array(2).fill({ pids: [], listening: false }))
    }
  }
}
