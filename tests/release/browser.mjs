import assert from 'node:assert/strict'
import { withOfflineSite } from '../site/offline-browser.mjs'
import { readFile } from 'node:fs/promises'

const templates = JSON.parse(await readFile('artifacts/preview/templates/manifest.json', 'utf8')).entries
await withOfflineSite(async (page, base) => {
  const failures = []
  page.on('requestfailed', (r) => {
    if (!r.failure()?.errorText.includes('ABORTED')) failures.push(r.url())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(base)
  const entry = page.locator('.beta-planner form input.au-input')
  await entry.fill('Keep this draft')
  await page.locator('.welcome-themes button').last().click()
  await page.locator('.lang').click()
  await page.locator('.appearance select').selectOption('dark')
  assert.equal(await entry.inputValue(), 'Keep this draft')
  await page.locator('.lang').click()
  await page.locator('.open-packs').click()
  const drawer = page.locator('.wardrobe-drawer[open]')
  await drawer.locator('.wardrobe-chooser button').first().click()
  await drawer.locator('.wardrobe-try').waitFor()
  await drawer.getByRole('button', { name: '安装并应用', exact: true }).click()
  await drawer.waitFor({ state: 'detached' })
  assert.equal(await entry.inputValue(), 'Keep this draft')
  assert.ok((await page.locator('.site-root').getAttribute('data-theme')).startsWith('external--'))
  for (const [w, h] of [
    [320, 680],
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    for (const route of [
      '#/welcome',
      '#/components',
      '#/charts',
      '#/pets',
      '#/ai',
      '#/templates',
      ...templates.map((t) => t.route),
    ]) {
      await page.goto(base + route)
      const ready =
        route === '#/welcome'
          ? '.beta-planner'
          : route === '#/components'
            ? '.guide'
            : route === '#/charts'
              ? '.lc-card canvas'
              : route === '#/pets'
                ? '.beta-pets'
                : route === '#/ai'
                  ? '.ai-grid'
                  : route === '#/templates'
                    ? '.template-list'
                    : 'main.example > section'
      await page.locator(ready).first().waitFor()
      await page.evaluate(async () => {
        await document.fonts.ready
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
        await Promise.all(
          [...document.images]
            .filter((im) => im.loading !== 'lazy' || im.getBoundingClientRect().top < innerHeight)
            .map((im) => im.decode()),
        )
      })
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        route + ' overflow at ' + w,
      )
    }
  }
  assert.deepEqual(failures, [])
  assert.equal(templates.length, 12)
})
console.log(
  'PASS offline navigation, local palette application, real draft and twelve templates at four widths',
)
