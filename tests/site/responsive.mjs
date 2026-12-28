import { chromium } from 'playwright'
import { resolve, join, basename } from 'node:path'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
if (process.env.AU_HEADLESS_SHELL)
  assert.match(
    basename(process.env.AU_HEADLESS_SHELL),
    /^(chrome-headless-shell|headless_shell)(\.exe)?$/,
  )
const { themes } = JSON.parse(await readFile('packages/ui/ai/manifest.json', 'utf8'))
const profile = await mkdtemp(join(tmpdir(), 'au-viewport-'))
const out = resolve('artifacts/responsive')
const local = pathToFileURL(resolve('artifacts/preview/index.html')).href
const sizes = [
  [320, 700],
  [375, 812],
  [390, 844],
  [430, 932],
  [600, 860],
  [768, 1024],
  [820, 1180],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
]
const routes = [
  'home',
  'charts',
  'themes',
  'templates',
  'templates/analytics',
  'templates/assets',
  'templates/schedule',
  'templates/kanban',
  'templates/playground',
  'templates/community',
  'templates/copilot',
  'pets',
  'templates/blog',
  'templates/inventory',
  'templates/knowledge',
  'templates/portfolio',
  'ai',
  'components',
  'components/Modal',
  'components/DeskCompanion',
  'components/DateRangePicker',
  'components/Table',
]
const warnings = [],
  results = []
let ctx
try {
  await mkdir(out, { recursive: true })
  ctx = await chromium.launchPersistentContext(profile, {
    headless: true,
    hasTouch: true,
    offline: true,
    executablePath: process.env.AU_HEADLESS_SHELL,
  })
  console.log(new Date().toISOString(), profile, 'browser via pipe')
  const page = ctx.pages()[0]
  page.setDefaultTimeout(3500)
  page.on('pageerror', (e) => warnings.push(e.message))
  await page.goto(local)
  const jump = async (route) => {
    await page.goto(local + '#/' + route)
    await page.waitForFunction(
      (name) =>
        name === 'home'
          ? location.hash === '#/home' && !!document.querySelector('.journal')
          : document.querySelector('nav a[aria-current="page"]')?.getAttribute('href') ===
              '#/' + name.split('/')[0] &&
            (!name.startsWith('components/') ||
              document.querySelector('.details h1')?.textContent?.startsWith(name.split('/')[1])) &&
            (!name.startsWith('templates/') ||
              !!document.querySelector(
                'main.example[data-template="' + name.split('/')[1] + '"] > section',
              )) &&
            (name !== 'charts' || !!document.querySelector('.lc-card canvas')),
      route,
    )
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    )
  }
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h })
    for (const lang of ['zh-CN', 'en-US']) {
      if ((await page.locator('html').getAttribute('lang')) !== lang) await page.locator('.lang').tap()
      for (const route of routes) {
        await jump(route)
        const measure = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - innerWidth,
          nav:
            document.querySelector('.top nav').scrollWidth -
            document.querySelector('.top nav').clientWidth,
        }))
        results.push({ w, h, lang, route, ...measure })
        if (measure.overflow > 1 || measure.nav > 1) warnings.push(results.at(-1))
      }
    }
  }
  for (const [width, height] of [
    [375, 812],
    [768, 1024],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await jump('home')
    await page.locator('.mast-copy button').tap()
    await page.locator('.journal-editor input').first().tap()
    await page
      .locator('.journal-editor input')
      .first()
      .fill('Meadow ' + width)
    await page.locator('.journal-editor textarea').tap()
    await page.keyboard.insertText('Draft 1\n一封信 002')
    const seals = page.locator('.seals button')
    assert.equal(await seals.count(), themes.length)
    for (const [i, theme] of themes.entries()) {
      await seals.nth(i).tap()
      assert.equal(await page.locator('.site-root').getAttribute('data-theme'), theme)
      assert.equal(await page.locator('.journal-editor textarea').inputValue(), 'Draft 1\n一封信 002')
    }
    assert.ok(themes.includes('sakura'))
    await seals.nth(themes.indexOf('sakura')).tap()
    await page.locator('.lang').tap()
    await page.locator('.journal-actions button').last().tap()
    await page.reload()
    assert.equal(await page.locator('.site-root').getAttribute('data-theme'), 'sakura')
    await page
      .locator('.entry-name')
      .filter({ hasText: 'Meadow ' + width })
      .first()
      .tap()
    assert.equal(await page.locator('.journal-editor textarea').inputValue(), 'Draft 1\n一封信 002')
    await page.screenshot({ path: join(out, 'journal-' + width + '.png'), fullPage: true })
    await jump('templates/inventory')
    const scroll = page.locator('.ax-stock .au-table-scroll')
    await scroll.evaluate((el) => {
      el.scrollLeft = el.scrollWidth
    })
    const action = page.locator('.ax-stock .ax-edit').first()
    await action.tap()
    const dialog = page.locator('dialog[open]')
    await dialog.waitFor()
    const bounds = await dialog.boundingBox()
    assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1 && bounds.height <= height + 1)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await jump('components/Modal')
    await page.locator('.live button').first().tap()
    await dialog.waitFor()
    await dialog.locator('.au-dialog-head button').first().tap()
    await dialog.waitFor({ state: 'hidden' })
  }
  await writeFile(join(out, 'metrics.json'), JSON.stringify({ results, warnings }, null, 2))
  console.log(
    results.length + ' viewport/locale/route combinations, alerts',
    warnings.length,
    warnings.slice(0, 12),
  )
  assert.deepEqual(warnings, [])
} finally {
  await ctx?.close()
  if (process.platform !== 'win32')
    for (let i = 0; i < 2; i++) {
      await new Promise((r) => setTimeout(r, 600))
      const processes = execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((l) => l.includes('--user-data-dir=' + profile))
      console.log('browser processes remaining', processes.length)
      assert.equal(processes.length, 0)
    }
  await rm(profile, { recursive: true, force: true })
}
