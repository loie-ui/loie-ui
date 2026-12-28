// Exercise prompts through the site's real controls. Keep clipboard content
// in the disposable browser page and compare downloads to the build output.
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { withOfflineSite } from './offline-browser.mjs'

const out = process.env.LOIE_GUIDE_REPORT
if (out) await mkdir(out, { recursive: true })
await withOfflineSite(async (page, target) => {
  await page.addInitScript(() => {
    window.__copies = []
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => window.__copies.push(text) },
      configurable: true,
    })
  })
  page.setDefaultTimeout(5200)
  await page.goto(target + '#/ai')
  const panel = page.locator('.agent-start')
  const tabs = panel.getByRole('radio')
  const prompt = panel.locator('pre')
  const archive = panel.locator('a[download]').first()
  for (const [language, en] of [
    ['zh-CN', false],
    ['en-US', true],
  ]) {
    if (en) {
      await page.locator('.top .lang').click()
      await page.locator('.appearance select').selectOption('dark')
      await page.locator('.density-control select').selectOption('large')
    }
    assert.equal(await page.locator('html').getAttribute('lang'), language)
    for (const [index, name] of ['pack-switcher', 'stream-and-choose', 'remote-table'].entries()) {
      await tabs.nth(index).click()
      assert.equal(await tabs.nth(index).getAttribute('aria-checked'), 'true')
      const text = await prompt.textContent()
      assert.match(text, [/CharacterWardrobe/, /stream-and-choose\.tsx/, /Table\.md/][index])
      assert.equal(await archive.getAttribute('href'), './ai/examples/' + name + '.tsx')
      const before = await page.evaluate(() => window.__copies.length)
      await panel.locator('.agent-prompt button').click()
      await page.waitForFunction((n) => window.__copies.length === n + 1, before)
      assert.equal(await page.evaluate(() => window.__copies.at(-1)), text)
      const download = page.waitForEvent('download')
      await archive.click()
      const file = await download
      assert.equal(file.suggestedFilename(), name + '.tsx')
      assert.deepEqual(
        await readFile(await file.path()),
        await readFile(join('artifacts/preview/ai/examples', file.suggestedFilename())),
      )
      await file.delete()
      for (const width of [1440, 820, 390, 320]) {
        await page.setViewportSize({ width, height: width > 820 ? 880 : 812 })
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
        await page.waitForTimeout(160)
        const info = await panel.evaluate((node) => ({
          client: document.documentElement.clientWidth,
          scroll: document.documentElement.scrollWidth,
          tabs: [...node.querySelectorAll('[role=radio]')].map((b) => b.scrollWidth <= b.clientWidth + 1),
          code: node.querySelector('pre').scrollWidth - node.querySelector('pre').clientWidth,
        }))
        assert.ok(
          info.scroll <= info.client + 1 && info.code <= 1 && info.tabs.every(Boolean),
          JSON.stringify({ language, name, width, info }),
        )
        if (out && (width === 1440 || width === 320))
          await page.screenshot({ path: join(out, [language, name, width].join('-') + '.png') })
      }
      await page.setViewportSize({ width: 1440, height: 880 })
      if (index === 0) {
        await panel.locator('.agent-brief button').click()
        await page.locator('.wardrobe-drawer[open]').waitFor()
        await page.keyboard.press('Escape')
        await page.locator('.wardrobe-drawer[open]').waitFor({ state: 'hidden' })
      }
    }
  }
  await tabs.last().press('ArrowLeft')
  assert.equal(await tabs.nth(1).getAttribute('aria-checked'), 'true')
  console.log(
    'PASS two languages, three tasks, 24 layouts, six local downloads and six page-only copy checks',
  )

  // Buttons can be clickable while the companion hides the last words of a
  // prompt. Check visible text positions in a touch browser after copying.
  const phone = await page
    .context()
    .browser()
    .newContext({ hasTouch: true, isMobile: true, offline: true, serviceWorkers: 'block' })
  try {
    await phone.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (value) => {
            window.__text = value
          },
        },
      }),
    )
    const mobile = await phone.newPage()
    mobile.setDefaultTimeout(5200)
    let readable = 0
    for (const [width, height] of [
      [320, 568],
      [375, 812],
    ]) {
      await mobile.setViewportSize({ width, height })
      await mobile.goto(target)
      await mobile.locator('.welcome-intro').waitFor()
      if (width === 375) await mobile.locator('.welcome-top .lang').tap()
      await mobile.getByRole('button', { name: width === 320 ? '打开导航' : 'Open navigation' }).tap()
      await mobile.locator('header nav a[href="#/ai"]:visible').first().tap()
      const action = mobile.locator('.agent-prompt figcaption button')
      await action.scrollIntoViewIfNeeded()
      await mobile.waitForTimeout(250)
      await action.tap()
      await mobile.waitForTimeout(260)
      const result = await mobile.evaluate(() => {
        const prompt = document.querySelector('.agent-prompt code')
        const range = document.createRange()
        const blocked = []
        let sampled = 0
        for (const el of document.querySelectorAll('.agent-brief p,.agent-prompt code')) {
          const text = el.firstChild
          if (text?.nodeType !== Node.TEXT_NODE) continue
          for (let i = 0; i < text.length; i++) {
            if (!text.textContent[i].trim()) continue
            range.setStart(text, i)
            range.setEnd(text, i + 1)
            const r = range.getBoundingClientRect()
            const x = r.x + r.width / 2,
              y = r.y + r.height / 2
            if (!r.width || !r.height || x < 0 || x >= innerWidth || y < 0 || y >= innerHeight) continue
            sampled++
            if (document.elementFromPoint(x, y)?.closest('.site-corner')) blocked.push([el.tagName, i])
          }
        }
        return { blocked, sampled, copied: window.__text === prompt.textContent }
      })
      if (out) await mobile.screenshot({ path: join(out, 'after-copy-' + width + '.png') })
      assert.ok(result.copied && result.sampled > 10, JSON.stringify(result))
      assert.deepEqual(result.blocked, [])
      readable += result.sampled
    }
    console.log('PASS narrow screen visible text after copy', readable)
  } finally {
    await phone.close()
  }
})
