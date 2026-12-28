// Standalone offline smoke for the actual remote ticket example. No preview
// server, credentials, API key or browser session is needed.
import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir, platform } from 'node:os'
import { join, basename } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { setTimeout as pause } from 'node:timers/promises'
const shell = process.env.AU_HEADLESS_SHELL
if (shell && !/^(chrome-headless-shell|headless_shell)(\.exe)?$/.test(basename(shell)))
  throw new Error('AU_HEADLESS_SHELL must point to Playwright Headless Shell')
const root = fileURLToPath(new URL('../../', import.meta.url))
const output = join(root, 'artifacts/table')
const tmp = await mkdtemp(join(tmpdir(), 'au-remote-table-'))
const profile = join(tmp, 'profile')
const processes = () =>
  platform() === 'win32'
    ? []
    : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((l) => l.includes(profile) && l.includes('headless'))
        .map((l) => l.trim().split(/\s+/)[0])
let context
try {
  await mkdir(output, { recursive: true })
  await build({
    absWorkingDir: root,
    stdin: {
      loader: 'tsx',
      resolveDir: root,
      contents: `
    import {createRoot} from 'react-dom/client'
    import {ThemeProvider} from './packages/ui/src/provider'
    import './packages/ui/src/base.css'
    import './packages/ui/src/feedback.css'
    import './packages/ui/src/table/style.css'
    import './packages/themes/src/style.css'
    import './packages/ui/src/motion.css'
    import {RemoteTableDemo} from './site/remote-table'
    const root=createRoot(document.getElementById('app'))
    window.render=(locale='en-US',size='medium',theme='amber',mode='light')=>root.render(
      <ThemeProvider mode={mode} theme={theme} locale={locale} size={size} style={{padding:32}}>
        <RemoteTableDemo/>
      </ThemeProvider>
    )
    window.render()
  `,
    },
    outfile: join(tmp, 'demo.js'),
    bundle: true,
    jsx: 'automatic',
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  const html = join(tmp, 'index.html')
  await writeFile(
    html,
    '<!doctype html><meta charset="UTF-8"/><link rel="stylesheet" href="demo.css"/><body style="margin:0"><main id="app"></main><script src="demo.js"></script></body>',
  )
  context = await chromium.launchPersistentContext(profile, {
    headless: true,
    offline: true,
    executablePath: shell,
    viewport: { width: 1000, height: 900 },
  })
  console.log(
    'Remote demo',
    new Date().toISOString(),
    profile,
    processes(),
    'pipe only, no listening server',
  )
  const page = context.pages()[0]
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.setDefaultTimeout(4500)
  await page.goto(pathToFileURL(html).href + '#/components/Table?rtPage=3')
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const ticket = (id) => page.locator('tr[data-row-key="T-' + id + '"]')
  const screen = async (name) => {
    await page.screenshot({ path: join(output, name + '.png'), fullPage: true })
  }
  await ticket(413).waitFor()
  await screen('ticket-wide')
  await ticket(413).locator('input').check()
  await btn('Page 4').click()
  await ticket(419).waitFor()
  assert.ok(page.url().includes('rtPage=4'))
  await ticket(419).locator('input').check()
  await btn('Sort Wait').click()
  await ticket(401).waitFor()
  await page.goBack()
  await ticket(419).waitFor()
  assert.equal(await ticket(419).locator('input').isChecked(), true)
  assert.ok(page.url().includes('rtPage=4'))
  await page.goBack()
  await ticket(413).waitFor()
  assert.equal(await ticket(413).locator('input').isChecked(), true)
  const supportsPicker = await page.evaluate(() => CSS.supports('appearance', 'base-select'))
  if (supportsPicker) {
    await page.getByLabel('Filter Team').click()
    await page.locator('.au-table-filter select:open').waitFor()
    await screen('ticket-picker')
    await page.keyboard.press('Escape')
  }
  await page.getByLabel('Filter Team').selectOption('1')
  await page.getByLabel('Filter State').selectOption('1')
  await ticket(402).waitFor()
  assert.ok(page.url().includes('rtStatus=active'))
  for (const width of [768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    for (const locale of ['zh-CN', 'en-US'])
      for (const size of ['small', 'medium', 'large']) {
        await page.evaluate(
          ([locale, size]) => window.render(locale, size, 'thunder', 'dark'),
          [locale, size],
        )
        await page.locator('.au-table[data-size="' + size + '"]').waitFor()
        await page.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))),
            ),
        )
        const metrics = await page.evaluate(() => {
          const t = document.querySelector('.au-table-scroll')
          const row = t.querySelector('tbody tr')
          const b = row.querySelector('.art-view')
          const r = b.getBoundingClientRect()
          return {
            width: innerWidth,
            doc: document.documentElement.scrollWidth,
            scroll: t.scrollWidth - t.clientWidth,
            headers: t.querySelectorAll('th[data-column]').length,
            clickable: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b,
            id: row.querySelector('.art-id').textContent,
            status: row.querySelector('.art-state').textContent,
          }
        })
        assert.equal(metrics.width, metrics.doc)
        assert.ok(metrics.scroll <= 1, JSON.stringify(metrics))
        assert.equal(metrics.clickable, true)
        assert.equal(metrics.id, 'T-402')
        assert.equal(metrics.status, locale === 'zh-CN' ? '处理中' : 'Active')
        if (width === 320) {
          assert.equal(metrics.headers, 3)
          if (size === 'large') await screen('ticket-narrow-' + locale)
        }
      }
  }
  if (supportsPicker) {
    await page.getByLabel('Filter State').click()
    await page.locator('.au-table-filter select:open').waitFor()
    await screen('ticket-picker-narrow')
    await page.keyboard.press('Escape')
  }
  await btn('Open ticket T-402').click()
  await page.locator('dialog:modal').waitFor()
  await page.keyboard.press('Escape')
  await btn('Clear filter Team').click()
  await ticket(402).waitFor()
  assert.ok(!page.url().includes('rtTeam'))
  await btn('Simulate error').click()
  await page.getByRole('alert').waitFor()
  await btn('Retry').click()
  await ticket(402).waitFor()
  await page.getByRole('switch').click()
  await btn('Refresh').click()
  await btn('Cancel request').click()
  await page.getByText('Request cancelled.').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'PASS remote ticket controls, browser Back, filters, 18 narrow layout cases, retry and cancellation',
  )
} finally {
  await context?.close()
  await pause(250)
  const first = processes()
  await pause(1000)
  const second = processes()
  console.log('Remaining profile processes', first, second)
  assert.deepEqual(second, [])
  await rm(tmp, { recursive: true, force: true })
}
