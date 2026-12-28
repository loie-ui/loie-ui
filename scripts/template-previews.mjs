// Invoke with tsx after the offline website build. Covers are real renders of
// the public examples, always in an empty, local-only project browser profile.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { templateHref, templateIds, templates } from '../site/template-index.ts'
import { withOfflineSite } from '../tests/site/offline-browser.mjs'

const out = resolve('site/public/template-previews')
const log = resolve('artifacts/template-checks')
// The preview gallery shows one coherent example week. Set time only in
// this disposable capture context. Interactive templates still use local time.
const sampleTime = '2026-12-27T12:00:00.000Z'
const trace = { captures: [], errors: [], sampleTime, timeZone: 'UTC' }
const requested = process.argv.slice(2)
const ids = requested.length ? requested : templateIds
for (const id of ids) assert.ok(templateIds.includes(id), 'Unknown template ' + id)
await mkdir(out, { recursive: true })
await mkdir(log, { recursive: true })
try {
  await withOfflineSite(async (page, base) => {
    await page.setViewportSize({ width: 1344, height: 1100 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      const args = new URLSearchParams(location.search)
      localStorage.setItem(
        'aurelia.prefs.v1',
        JSON.stringify({
          locale: args.get('language'),
          mode: args.get('mode'),
          theme: args.get('palette'),
          size: 'medium',
        }),
      )
    })
    const browser = await page.context().newCDPSession(page)
    try {
      await browser.send('Emulation.setTimezoneOverride', { timezoneId: trace.timeZone })
      await page.clock.setFixedTime(new Date(sampleTime))
      for (const id of ids)
        for (const locale of ['zh-CN', 'en-US'])
          for (const mode of ['light', 'dark']) {
            const theme = templates[id].theme
            const params = new URLSearchParams({ language: locale, mode, palette: theme })
            await page.goto(base + '?' + params + templateHref(id))
            assert.equal(await page.evaluate(() => new Date().toISOString()), sampleTime)
            // Only the template is distributed. The floating site companion
            // belongs to the outer gallery and must not be baked into covers.
            await page.addStyleTag({ content: '.site-root .site-corner {display:none!important}' })
            const card = page.locator('main.example[data-template="' + id + '"]')
            await card.locator(':scope > :is(section,article,div):not(.appbar)').first().waitFor()
            assert.equal(await page.locator('html').getAttribute('lang'), locale)
            const root = page.locator('.site-root')
            assert.equal(await root.getAttribute('data-theme'), theme)
            assert.equal(await root.getAttribute('data-mode'), mode)
            if (id === 'analytics') await card.locator('canvas').first().waitFor()
            const top = await card.evaluate(async (el) => {
              const bar = el.querySelector('.appbar').getBoundingClientRect()
              await document.fonts.ready
              await Promise.all(
                [...el.querySelectorAll('img')]
                  .filter((im) => im.getBoundingClientRect().top <= bar.bottom + 790)
                  .map((im) => im.decode()),
              )
              await new Promise((done) =>
                requestAnimationFrame(() =>
                  requestAnimationFrame(() => requestAnimationFrame(() => done())),
                ),
              )
              return Math.ceil(bar.bottom + window.scrollY) + 2
            })
            assert.ok(top >= 1 && top < 340, 'Unexpected content offset: ' + id + ' at ' + top)
            const { data } = await browser.send('Page.captureScreenshot', {
              format: 'webp',
              quality: 94,
              captureBeyondViewport: true,
              clip: { x: 0, y: top, width: 1344, height: 756, scale: 1 },
            })
            const file = id + '-' + locale + '-' + mode + '.webp'
            const bytes = Buffer.from(data, 'base64')
            assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
            assert.ok(bytes.length > 3900, file + ' rendered blank')
            await writeFile(join(out, file), bytes)
            trace.captures.push({ file, theme, top, bytes: bytes.length })
          }
    } finally {
      await browser.detach()
    }
  }, trace)
  console.log('Captured', trace.captures.length, 'template previews')
} finally {
  await writeFile(join(log, 'previews-' + Date.now() + '.json'), JSON.stringify(trace, null, 2) + '\n')
}
