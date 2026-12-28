import { transform } from 'esbuild'
import { chromium } from 'playwright'
import { mkdtemp, rm, mkdir, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const target = process.env.AU_URL ?? pathToFileURL(resolve('artifacts/preview/index.html')).href
if (!/^(http:\/\/127\.0\.0\.1:\d+\/|file:\/\/)/.test(target)) throw Error('Use a local build only')
const out = resolve('artifacts/visual')
const { components, themes } = JSON.parse(await readFile('packages/ui/ai/manifest.json', 'utf8'))
if (process.env.AU_HEADLESS_SHELL)
  assert.match(
    basename(process.env.AU_HEADLESS_SHELL),
    /^(chrome-headless-shell|headless_shell)(\.exe)?$/,
  )
const profile = await mkdtemp(join(tmpdir(), 'aurelia-site-'))
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const issues = [],
  requests = []
let browser
try {
  await mkdir(out, { recursive: true })
  browser = await chromium.launchPersistentContext(profile, {
    headless: true,
    executablePath: process.env.AU_HEADLESS_SHELL,
    viewport: { width: 1440, height: 945 },
  })
  console.log(new Date().toISOString(), profile, process.pid, 'pipe')
  const page = browser.pages()[0]
  page.setDefaultTimeout(4500)
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) issues.push(m.text().slice(0, 130))
  })
  page.on('requestfailed', (r) => {
    if (!r.failure()?.errorText.includes('ABORTED')) requests.push(r.url())
  })
  await page.goto(target)
  await page.locator('.welcome-hero').waitFor()
  await capture('welcome')
  await check('welcome')
  assert.equal(await page.locator('a[href="#/home"]').count(), 0)
  await page.goto(target + '#/home')
  await page.locator('.mast-copy').waitFor()
  async function capture(name) {
    await page.evaluate(async () => {
      await Promise.all(
        [...document.images].filter((img) => img.loading !== 'lazy').map((img) => img.decode()),
      )
    })
    await page.screenshot({ path: join(out, name + '.png'), animations: 'disabled', fullPage: true })
  }
  async function check(name) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (overflow > 1) issues.push(name + ' overflow ' + overflow)
  }
  await capture('home')
  await page.locator('.journal-editor input').first().fill('Astral notes')
  const seals = page.locator('.seals button')
  assert.equal(await seals.count(), themes.length)
  for (const [i, theme] of themes.entries()) {
    await seals.nth(i).click()
    assert.equal(await seals.nth(i).getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('.site-root').getAttribute('data-theme'), theme)
    assert.equal(await page.locator('.journal-editor input').first().inputValue(), 'Astral notes')
    await check('theme ' + theme)
    if (theme === 'lyre' || theme === 'sakura') await capture('theme' + i)
  }
  await page.locator('.lang').click()
  await page.locator('.appearance select').selectOption('dark')
  assert.equal(await page.locator('.journal-editor input').first().inputValue(), 'Astral notes')
  await page.locator('.journal-actions button').last().click()
  await page.reload()
  await page.getByText('Astral notes', { exact: true }).first().waitFor()
  assert.ok(themes.includes('amber'))
  await seals.nth(themes.indexOf('amber')).click()
  await capture('dark')
  const go = async (hash) => {
    await page.goto(target + '#/' + hash)
    await page.waitForFunction((name) => location.hash === '#/' + name, hash)
  }
  await go('components/Button')
  await page.locator('.details .live').waitFor()
  await capture('button')
  await go('themes')
  await page.locator('.studio input[type=color]').waitFor()
  assert.deepEqual(await page.locator('.theme-options button small').allTextContents(), themes)
  const getPreview = () => page.locator('.studio pre').innerText()
  await transform(await getPreview(), { loader: 'tsx' })
  await page.locator('.studio input[type=color]').fill('#1a472c')
  await page.locator('.studio input[role=switch]').first().check()
  const snippet = await getPreview()
  assert(snippet.includes('#1a472c') && snippet.includes('data-cursor="quill"'))
  await transform(snippet, { loader: 'tsx' })
  await page.locator('.studio input[role=switch]').first().uncheck()
  for (const width of [1360, 375]) {
    await page.setViewportSize({ width, height: 840 })
    for (const name of [
      'home',
      'components',
      'themes',
      'charts',
      'ai',
      'templates',
      'templates/playground',
      'templates/analytics',
      'templates/kanban',
      'templates/assets',
      'templates/schedule',
      'templates/inventory',
      'templates/blog',
      'templates/knowledge',
      'templates/community',
      'templates/copilot',
      'templates/portfolio',
    ]) {
      await go(name)
      await page
        .locator(
          name === 'home'
            ? '.mast-copy'
            : name === 'components'
              ? '.directory'
              : name === 'charts'
                ? '.lc-card canvas'
                : name === 'templates'
                  ? '.template-list'
                  : name.includes('/')
                    ? 'main.example > section'
                    : '.mini-hero',
        )
        .first()
        .waitFor()
      await page.waitForTimeout(90)
      await check(name + ' ' + width)
      if (['home', 'themes', 'templates/inventory', 'templates/knowledge'].includes(name))
        await capture(name.replace('/', '-') + width)
    }
    if (!process.argv.includes('--quick')) {
      for (const c of components) {
        await go('components/' + c.name)
        await page.locator('.details .live').waitFor()
        await page.waitForFunction(
          (name) => document.querySelector('.details h1')?.textContent?.startsWith(name),
          c.name,
        )
        await check(c.name + ' ' + width)
        const over = await page.locator('.live').evaluate((el) => el.scrollWidth - el.clientWidth)
        if (over > 1) issues.push(c.name + ' content overflow ' + over + ' at ' + width)
      }
    }
  }
  console.log('Issues', [...new Set(issues)], requests.slice(0, 8))
  assert.equal(issues.length + requests.length, 0)
} finally {
  await browser?.close()
  if (process.platform !== 'win32')
    for (let i = 0; i < 2; i++) {
      await pause(470)
      const processes = execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((l) => l.includes('--user-data-dir=' + profile))
      console.log('Remaining browser processes', processes.length)
      assert.equal(processes.length, 0)
    }
  await rm(profile, { recursive: true, force: true })
}
