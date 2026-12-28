// Exercise the real website bundle, without an application server or a shared browser.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { withOfflineSite } from './offline-browser.mjs'

const trace = { steps: [], requests: [], failures: [], aborted: [] }
const out = process.env.LOIE_CORNER_REPORT
if (out) await mkdir(out, { recursive: true })
function pass(step) {
  trace.steps.push(step)
  console.log('PASS', step)
}
function observe(page) {
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (!['file:', 'data:', 'blob:'].includes(url.protocol)) trace.failures.push('unexpected origin')
    if (/\/loie-(corner|motion)\//.test(url.pathname))
      trace.requests.push(url.pathname.split('/').slice(-2).join('/'))
  })
  page.on('requestfailed', (request) => {
    const code = request.failure()?.errorText || 'unknown'
    ;(code.includes('ABORTED') ? trace.aborted : trace.failures).push([
      code,
      request.url().split('/').at(-1),
    ])
  })
}
async function shot(page, label, whole = false) {
  if (!out) return
  const { width, height } = page.viewportSize()
  const clip = whole
    ? undefined
    : {
        x: width - Math.min(width, 310),
        y: height - Math.min(height, 360),
        width: Math.min(width, 310),
        height: Math.min(height, 360),
      }
  await page.screenshot({ path: join(out, label + '.png'), clip })
}

// Playwright's click checks only its chosen action point. The rest of a
// button and the right edge of a text input must remain usable as well.
async function clearTarget(target) {
  const blocked = await target.evaluate((el) => {
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height || rect.bottom > innerHeight || rect.top < 0)
      return ['outside viewport']
    const denied = []
    for (const x of [0.12, 0.3, 0.5, 0.7, 0.88])
      for (const y of [0.12, 0.3, 0.5, 0.7, 0.88]) {
        const top = document.elementFromPoint(rect.left + x * rect.width, rect.top + y * rect.height)
        if (top?.closest('.site-corner') || (x === 0.5 && y === 0.5 && !el.contains(top)))
          denied.push([x, y])
      }
    return denied
  })
  assert.deepEqual(blocked, [])
}
const clip = (page, name) =>
  page.waitForFunction((expected) => {
    const canvas = document.querySelector('.site-buddy canvas')
    return (
      canvas?.dataset.clip === expected &&
      canvas.width > 0 &&
      canvas.height > 0 &&
      getComputedStyle(canvas).opacity === '1'
    )
  }, name)

try {
  await withOfflineSite(async (page, base) => {
    observe(page)
    const mascot = page.locator('.site-buddy')
    const face = mascot.locator('.au-companion-figure')
    const button = (name) => mascot.getByRole('button', { name, exact: true })
    const goto = async (route) => {
      await page.goto(base + '#/' + route)
      await page.waitForURL(base + '#/' + route)
    }
    const box = async () => {
      const r = await face.boundingBox()
      assert.ok(r)
      return r
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(base)
    await clip(page, 'idle')
    assert.equal(await mascot.getAttribute('aria-label'), '小白瓷')
    assert.equal(await mascot.getAttribute('data-variant'), 'classic')
    assert.deepEqual(await mascot.locator('canvas').evaluate((c) => [c.width, c.height]), [384, 384])
    const r = await box()
    assert.ok(r.x > 1200 && r.y > 600 && r.x + r.width <= 1440 && r.y + r.height <= 900)
    assert.deepEqual([...new Set(trace.requests)], ['loie-corner/classic-idle.webp'])
    await page.waitForTimeout(920)
    await shot(page, 'desktop', true)
    await face.hover()
    await shot(page, 'tools')
    await face.click()
    await clip(page, 'hello')
    await page.waitForTimeout(840)
    await shot(page, 'wave')
    await button('休眠').click()
    await page.waitForFunction(() => document.querySelector('.site-buddy').dataset.action === 'sleep')
    await mascot
      .locator('.au-companion-controls')
      .getByRole('button', { name: '唤醒', exact: true })
      .click()
    await clip(page, 'idle')
    pass('default half-body, one requested sheet, wave, sleep and wake')

    const start = await box()
    await page.mouse.move(start.x + start.width * 0.3, start.y + start.height * 0.46)
    await page.mouse.down()
    await page.mouse.move(710, 320, { steps: 16 })
    await clip(page, 'lift')
    await page.mouse.move(38, 862, { steps: 12 })
    await page.mouse.up()
    await clip(page, 'peek')
    await page.waitForTimeout(290)
    const edge = await box()
    assert.ok(edge.x < 5)
    await page.mouse.move(edge.x + edge.width * 0.68, edge.y + edge.height * 0.72)
    await page.mouse.down()
    await page.mouse.move(1130, 438, { steps: 18 })
    await clip(page, 'tug')
    await page.mouse.up()
    await page.waitForFunction(() => {
      const pet = document.querySelector('.site-buddy')
      return (
        !pet.dataset.dragging &&
        !pet.dataset.peek &&
        !pet.dataset.settling &&
        pet.getBoundingClientRect().x > 900
      )
    })
    await face.press('ArrowLeft')
    assert.ok((await box()).x < 100)
    await face.press('ArrowRight')
    assert.ok((await box()).x > 1100)
    pass('lift, corner peek, one-press pull out, sleeve and keyboard positioning')

    await face.hover()
    await button('收起小白瓷').click()
    await button('展开小白瓷').waitFor()
    assert.equal(await mascot.locator('canvas').count(), 0)
    await page.mouse.move(2, 2)
    await page.reload()
    await button('展开小白瓷').waitFor()
    const count = trace.requests.length
    await page.locator('button.lang').click()
    await button('Show Xiaobaici').waitFor()
    await page.locator('.welcome-themes button').last().click()
    await goto('components')
    await page.locator('.directory').waitFor()
    await button('Show Xiaobaici').waitFor()
    assert.equal(trace.requests.length, count)
    await goto('welcome')
    await shot(page, 'recall')
    await button('Show Xiaobaici').press('Enter')
    await clip(page, 'idle')
    assert.ok(await face.evaluate((el) => el === document.activeElement))
    await page.locator('.lang').click()
    await page.locator('.appearance select').selectOption('dark')
    await page.waitForTimeout(280)
    await shot(page, 'night', true)
    pass('minimize, no idle requests, persistence, language, theme and keyboard recall')

    await page.locator('.open-packs').click()
    await page.locator('.wardrobe-drawer[open]').waitFor()
    await mascot.waitFor({ state: 'hidden' })
    await page.keyboard.press('Escape')
    await clip(page, 'idle')
    await page.locator('.welcome-watch').click()
    await mascot.waitFor({ state: 'hidden' })
    assert.equal((await page.locator('.au-companion:visible').count()) <= 1, true)
    await page.evaluate(() => window.scrollTo(0, 0))
    await clip(page, 'idle')
    await goto('pets')
    await page.locator('.pet-stage').first().waitFor()
    assert.equal(await mascot.count(), 0)
    await goto('components/DeskCompanion')
    await page.locator('.details .live').waitFor()
    assert.equal(await mascot.count(), 0)
    await goto('components/Input')
    await page.locator('.details .live').waitFor()
    await clip(page, 'idle')
    const input = page.locator('.details .live input').first()
    await input.fill('draft')
    await clip(page, 'typing')
    assert.equal(await input.inputValue(), 'draft')
    assert.ok(await input.evaluate((el) => el === document.activeElement))
    assert.ok(!((await mascot.textContent()) || '').includes('draft'))
    pass('drawer and inline actor take precedence, no duplicate demo pet, typing keeps focus')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(base)
    await mascot.waitFor()
    await page.waitForFunction(() => document.querySelector('.site-buddy')?.dataset.paused === 'true')
    assert.equal(await mascot.locator('canvas').count(), 0)
    await mascot.locator('.au-loie-portrait').waitFor()
    await shot(page, 'reduced')
    pass('reduced motion shows a static portrait')

    const touch = await page
      .context()
      .browser()
      .newContext({
        hasTouch: true,
        viewport: { width: 390, height: 844 },
        offline: true,
        serviceWorkers: 'block',
      })
    try {
      const mobile = await touch.newPage()
      mobile.setDefaultTimeout(4500)
      observe(mobile)
      mobile.on('pageerror', (e) => trace.failures.push(e.message))
      await mobile.goto(base)
      await clip(mobile, 'idle')
      const pet = mobile.locator('.site-buddy')
      const finger = pet.locator('.au-companion-figure')
      await mobile.waitForTimeout(900)
      await shot(mobile, 'mobile', true)
      await finger.tap()
      await clip(mobile, 'hello')
      await pet.locator('.au-companion-minimize').tap()
      const recall = pet.getByRole('button', { name: '展开小白瓷' })
      await recall.waitFor()
      await shot(mobile, 'mobile-badge', true)
      await recall.tap()
      await clip(mobile, 'idle')
      await mobile.setViewportSize({ width: 320, height: 640 })
      await mobile.waitForTimeout(260)
      const rect = await finger.boundingBox()
      assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= 320 && rect.y + rect.height <= 640)
      assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 320)
      await mobile.locator('.welcome-watch').tap()
      await pet.waitFor({ state: 'hidden' })
      pass('touch, narrow screen, minimize and restore')

      await mobile.setViewportSize({ width: 320, height: 568 })
      await mobile.goto(base)
      await mobile.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await mobile.locator('.welcome-top .lang').tap()
      await mobile.locator('html[lang="en-US"]').waitFor()
      await mobile.reload()
      await mobile.waitForFunction(() =>
        document
          .querySelector('.welcome-intro')
          ?.getAnimations()
          .every((animation) => animation.playState === 'finished'),
      )
      await clip(mobile, 'idle')
      await clearTarget(mobile.locator('.welcome-primary'))
      await shot(mobile, 'cold-en', true)
      // Wider fallback fonts used to stack the two buttons over the only
      // free corner. Exercise the actual hit areas as well as the artwork.
      const wider = await mobile.addStyleTag({
        content:
          '.welcome * { font-family: Arial, sans-serif !important; letter-spacing: .06em !important }',
      })
      try {
        await mobile.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        )
        const primary = mobile.locator('.welcome-primary')
        const watch = mobile.locator('.welcome-watch')
        const [left, right] = await Promise.all([primary.boundingBox(), watch.boundingBox()])
        assert.ok(left && right && left.height >= 44 && right.height >= 44)
        assert.ok(Math.abs(left.y - right.y) < 2 && left.x + left.width < right.x)
        await clearTarget(primary)
        await clearTarget(watch)
        await clip(mobile, 'idle')
        await shot(mobile, 'wide-font-en', true)
      } finally {
        await wider.evaluate((node) => node.remove())
      }
      const start = await finger.boundingBox()
      await mobile.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
      await mobile.mouse.down()
      await mobile.mouse.move(42, 273, { steps: 16 })
      await mobile.mouse.up()
      await mobile.waitForFunction(() => {
        const actor = document.querySelector('.site-buddy')
        return (
          actor &&
          !actor.dataset.dragging &&
          !actor.dataset.settling &&
          actor.getBoundingClientRect().left < 40 &&
          getComputedStyle(actor).visibility === 'visible'
        )
      })
      await clip(mobile, 'idle')
      await clearTarget(mobile.locator('.welcome-primary'))
      await shot(mobile, 'released', true)
      pass('English cold start and compact release beside a primary link')

      await mobile.goto(base + '#/templates/copilot')
      const composer = mobile.locator('.au-x-sender textarea')
      await composer.waitFor()
      await composer.fill('keep my draft')
      await composer.blur()
      const verifyComposer = async (width, gap) => {
        // Measure the new layout: resizing can rewrap the prompt row and change
        // the document height. Scroll just once, then verify the actual location.
        await mobile.evaluate(async (gap) => {
          await document.fonts.ready
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
          window.scrollTo({
            top: document.documentElement.scrollHeight - innerHeight - gap,
            behavior: 'instant',
          })
        }, gap)
        await mobile.waitForTimeout(240)
        const state = await mobile.evaluate(() => {
          const dock = document.querySelector('.site-corner')
          const box = (selector) => {
            const rect = document.querySelector(selector)?.getBoundingClientRect()
            return rect && [rect.x, rect.y, rect.width, rect.height].map(Math.round)
          }
          return {
            viewport: [innerWidth, innerHeight],
            remaining: document.documentElement.scrollHeight - innerHeight - scrollY,
            pet: box('.site-buddy'),
            sender: box('.au-x-sender'),
            hidden: dock?.hidden,
            yielding: dock?.hasAttribute('data-avoid-focus'),
            compact: dock?.hasAttribute('data-compact'),
          }
        })
        console.log('Composer layout', { width, gap, ...state })
        assert.deepEqual(state.viewport, [width, 780])
        assert.ok(Math.abs(state.remaining - gap) <= 1, 'Composer scroll position changed after layout')
        await clearTarget(mobile.locator('.au-x-sender button'))
        await clearTarget(composer)
        await pet.waitFor({ state: 'visible' })
        assert.ok(
          await finger.evaluate((el) => {
            const r = el.getBoundingClientRect()
            return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          }),
          'The companion must still be reachable',
        )
        assert.equal(await composer.inputValue(), 'keep my draft')
      }
      for (const width of [320, 375, 430, 768, 1280]) {
        await mobile.setViewportSize({ width, height: 780 })
        await verifyComposer(width, 0)
      }
      pass('send button and draft are clear at five widths, including touch')
      // Keep the controls usable if one extra row appears after reaching the end.
      for (const width of [768, 1280]) {
        await mobile.setViewportSize({ width, height: 780 })
        await verifyComposer(width, 48)
      }
      pass('the companion leaves the composer usable one line above the end')
    } finally {
      await touch.close()
    }
    assert.deepEqual(trace.failures, [])
  }, trace)
} finally {
  if (out) await writeFile(join(out, 'checks.json'), JSON.stringify(trace, null, 2) + '\n')
}
