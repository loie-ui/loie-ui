import { withOfflineSite } from '../site/offline-browser.mjs'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const out = 'artifacts/reactions'
await mkdir(out, { recursive: true })
const trace = { cases: [], clips: [], failed: [], interruptions: [], requests: [] }
try {
  await withOfflineSite(async (page, base) => {
    page.on('request', (request) => trace.requests.push(request.url().split('/').slice(-2).join('/')))
    page.on('requestfailed', (r) => {
      const code = r.failure()?.errorText || 'unknown'
      ;(code.includes('ABORTED') ? trace.interruptions : trace.failed).push([
        code,
        r.url().split('/').pop(),
      ])
    })
    const actor = page.locator('.welcome-actor')
    const password = page.locator('.live-secret input')
    const draft = page.locator('.live-add input')
    const add = page.locator('.live-add button')
    const image = page.locator('.welcome-portrait')
    const style = page.locator('.welcome-cast [role=radio]')
    const palette = page.locator('.welcome-themes button')
    const paint = () =>
      page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const waitForClip = async (name) => {
      await page.waitForFunction(
        (n) => document.querySelector('.welcome-actor canvas')?.dataset.clip === n,
        name,
      )
      const result = await actor.locator('canvas').evaluate((canvas) => {
        const rect = canvas.getBoundingClientRect()
        return {
          name: canvas.dataset.clip,
          width: canvas.width,
          height: canvas.height,
          visible: rect.y < innerHeight && rect.bottom > 0,
          opacity: getComputedStyle(canvas).opacity,
        }
      })
      assert.ok(
        result.width > 0 && result.height > 0 && result.visible && result.opacity === '1',
        JSON.stringify(result),
      )
      trace.clips.push(result.name)
    }
    for (const [width, height, variant, lang, mode] of [
      [1440, 900, 'classic', 'zh-CN', 'light'],
      [390, 844, 'chibi', 'zh-CN', 'dark'],
      [320, 640, 'classic', 'en-US', 'light'],
      [820, 1024, 'chibi', 'en-US', 'dark'],
    ]) {
      await page.goto('about:blank')
      await page.setViewportSize({ width, height })
      await page.goto(base)
      await image.waitFor()
      if ((await page.locator('html').getAttribute('lang')) !== lang)
        await page.locator('.welcome-top .lang').click()
      await page.locator('.appearance select').selectOption(mode)
      await paint()
      await image.evaluate((im) => im.decode())
      assert.equal(await image.evaluate((im) => im.currentSrc.includes('-night')), mode === 'dark')
      assert.equal(await page.locator('.welcome-backdrop .welcome-portrait').count(), 1)
      if (!trace.cases.length)
        assert.deepEqual(
          trace.requests.filter((u) => u.includes('loie-motion/')),
          [],
        )
      await page.locator('.welcome-watch').click()
      // The password pose can start mid-scroll. Clicking the style switch at
      // that point can make Playwright scroll the actor out of view and pause it.
      // Observe the landing position without scrolling or refocusing the field.
      await page.waitForFunction(() => {
        const panel = document.querySelector('.welcome-live')?.getBoundingClientRect()
        const actor = document.querySelector('.welcome-actor')?.getBoundingClientRect()
        const field = document.querySelector('.live-secret input')
        if (!panel || !actor || !field) return false
        const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 1
        return (
          (Math.abs(panel.top) <= 1 || atEnd) &&
          actor.bottom > 0 &&
          actor.top < innerHeight &&
          field.getBoundingClientRect().bottom <= innerHeight &&
          document.activeElement === field
        )
      })
      await waitForClip('password')
      assert.ok(
        await password.evaluate(
          (el) =>
            document.activeElement === el && el.readOnly && !el.value && !el.name && el.form === null,
        ),
      )
      if (variant === 'chibi') {
        await style.last().click()
        await actor.locator('.au-ca[data-variant="chibi"]').waitFor({ state: 'attached' })
        await password.click()
        assert.ok(await password.evaluate((el) => document.activeElement === el))
        await waitForClip('password')
      }
      assert.equal(await actor.getAttribute('data-variant'), variant)
      await page.waitForFunction(
        () => document.querySelector('.live-secret input').getBoundingClientRect().bottom <= innerHeight,
      )
      await page.waitForTimeout(620)
      await page.screenshot({ path: join(out, variant + '-' + width + '-password.png') })
      await add.click()
      await waitForClip('invalid')
      assert.equal(await page.locator('.beta-planner li').count(), 0)
      assert.ok(await page.locator('.live-error').isVisible())
      // Wait for the validation feedback to finish. Its priority is intentionally
      // higher than typing, even when the field is corrected immediately.
      await page.waitForFunction(() => !document.querySelector('.welcome-actor').dataset.reaction)
      await draft.fill('Plan a night hike')
      await waitForClip('typing')
      await palette.last().click()
      assert.equal(await draft.inputValue(), 'Plan a night hike')
      await page.locator('.live-add').scrollIntoViewIfNeeded()
      await page
        .locator('.welcome-live')
        .evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }))
      await add.click()
      await waitForClip('saved')
      assert.equal(await draft.inputValue(), '')
      assert.equal(
        await draft.evaluate((el) => el.matches(':user-invalid')),
        false,
        'No validation error after a successful save',
      )
      assert.equal(await page.locator('.beta-planner li').first().textContent(), 'Plan a night hike')
      const counter = page.locator('.live-task-head span')
      assert.equal(await counter.textContent(), '2 / 4')
      const task = page.locator('.beta-planner li input[type=checkbox]').first()
      await task.check()
      assert.equal(await counter.textContent(), '3 / 4')
      await page.waitForTimeout(680)
      await page.screenshot({ path: join(out, variant + '-' + width + '-saved.png') })
      await page.locator('.welcome-live .live-foot button').click()
      const panel = page.locator('.wardrobe-drawer[open]')
      await panel.waitFor()
      await paint()
      assert.equal(await actor.getAttribute('data-paused'), 'true')
      assert.equal(await actor.locator('canvas[data-clip]').count(), 0, 'No video behind the wardrobe')
      await page.keyboard.press('Escape')
      await panel.waitFor({ state: 'detached' })
      await actor.scrollIntoViewIfNeeded()
      await waitForClip('idle')
      assert.equal(await actor.getAttribute('data-paused'), 'false')
      assert.equal(await page.locator('.beta-planner li').textContent(), 'Plan a night hike')
      assert.ok(await task.isChecked())
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
        false,
      )
      trace.cases.push({ width, height, variant, lang, mode })
      console.log('PASS', width, lang, variant, mode, 'focus, invalid, typing, saved, drawer')
    }
    assert.deepEqual(trace.failed, [])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('about:blank')
    await page.goto(base)
    await page.locator('.welcome-watch').click()
    await paint()
    assert.equal(await actor.locator('canvas').count(), 0)
    assert.ok(await actor.locator('.au-loie-portrait').isVisible())
    assert.ok(
      await actor
        .locator('.au-loie-portrait')
        .evaluate((n) => getComputedStyle(n).backgroundImage.includes('classic-still.webp')),
    )
    await draft.fill('Still works')
    await add.click()
    assert.equal(await page.locator('.beta-planner li').first().textContent(), 'Still works')
    await page.goto(base + '#/components')
    await page.locator('.directory').waitFor()
    assert.equal(await actor.count(), 0)
    console.log('PASS reduced motion, static pose, note and unmount')
  }, trace)
} finally {
  await writeFile(join(out, 'results.json'), JSON.stringify(trace, null, 2) + '\n')
}
