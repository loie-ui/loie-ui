import assert from 'node:assert/strict'
import { setTimeout as pause } from 'node:timers/promises'

// Twelve transparent cells with distinct colours. Exercise a real browser
// WebP decoder without relying on artwork or network availability.
export async function actionSheet(page, carry = false) {
  const data = await page.evaluate(
    (scale) => {
      const sheet = document.createElement('canvas')
      sheet.width = 384 * scale
      sheet.height = 384 * scale
      const ctx = sheet.getContext('2d')
      ctx.scale(scale, scale)
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = 'rgb(' + (20 + 19 * i) + ', 120, 180)'
        ctx.fillRect((i % 4) * 96 + 20, Math.floor(i / 4) * 128 + 12, 56, 104)
      }
      return sheet.toDataURL('image/webp', 1)
    },
    carry ? 2.5 : 1,
  )
  assert.match(data, /^data:image\/webp;/)
  return {
    path: carry ? 'carry.webp' : 'sequence.webp',
    contents: Buffer.from(data.split(',')[1], 'base64'),
  }
}

// Check the actual rotation origin and captured marker, not just the selected
// action name. A 240 × 320 host sheet has different joints from the built-in CSS shape.
export async function checkCarry(page, { reset, grab, move, press, release, wait }) {
  const sheet = { src: './loie/carry.webp', columns: 4, rows: 3, frames: 12, fps: 12 }
  const point = { x: 401, y: 301 }
  const playing = (name) => page.locator('.au-companion-performance[data-clip="' + name + '"]').waitFor()
  const still = page.locator('.au-loie-portrait')
  async function contact(grip, variant, animated) {
    const held = await wait(
      'captured pointer on the contact marker',
      (s) =>
        s.grip === grip &&
        s.captured.length === 1 &&
        Math.abs(s.center.x + s.center.width / 2 - point.x) < 1 &&
        Math.abs(s.center.y + s.center.height / 2 - point.y) < 1,
    )
    assert.equal(held.listeners.observers, 2, 'visibility and one active contact observer')
    const { width, height, x, y } = await page.locator('.au-companion-body').evaluate((el) => {
      const { width, height } = el.parentElement.getBoundingClientRect()
      const [x, y] = el.style.transformOrigin.split(' ').map(parseFloat)
      return { width, height, x, y }
    })
    const chibi = variant === 'chibi'

    if (!animated) {
      const bounds = await still.evaluate((el) => ({
        w: el.offsetWidth,
        h: el.offsetHeight,
        left: el.offsetLeft,
        top: el.offsetTop,
      }))
      const fx = (x - bounds.left) / bounds.w
      const fy = (y - bounds.top) / bounds.h
      const contactPoint = { grip, variant, fx, fy }
      console.log('Static shape contact', contactPoint)
      assert.ok(Math.hypot(fx - 0.5, fy - 0.5) < 0.43, JSON.stringify(contactPoint))
      if (grip === 'lift') assert.ok(fx < 0.42 && fy < 0.35)
      else assert.ok(fx > 0.73 && fy > 0.5)
      assert.ok(await still.isVisible())
      return
    }
    const [w, h, u, v] = [240, 320, ...(grip === 'lift' ? [60, 42] : chibi ? [64, 128] : [82, 96])]
    const scale = Math.min(width / w, height / h)
    const expected = [(width - w * scale) / 2 + u * scale, height - (h - v) * scale]
    assert.ok(
      Math.hypot(x - expected[0], y - expected[1]) < 0.5,
      JSON.stringify({ variant, grip, animated, origin: [x, y], expected }),
    )
    assert.equal(await still.isVisible(), !animated)
  }
  for (const variant of ['chibi', 'classic']) {
    for (const grip of ['lift', 'tug']) {
      const side = grip === 'lift' ? 0.28 : 0.71
      await reset({ variant, actionSet: { [variant]: { lift: sheet, tug: sheet, peek: sheet } } })
      await grab(side, point)
      await playing(grip)
      await contact(grip, variant, true)
      const { width, height } = page.viewportSize()
      await move({ x: grip === 'lift' ? 20 : width - 20, y: height - 24 })
      await page.mouse.up()
      await playing('peek')
      const dock = await page.locator('.au-companion-figure').boundingBox()
      assert.ok(Math.abs(dock.width / dock.height - 0.75) < 0.01)
      await press(side, 0.75)
      await move(point)
      await playing(grip)
      await contact(grip, variant, true)
      await release()
      await reset({ variant, actionSet: { [variant]: { idle: sheet } } })
      await playing('idle')
      await grab(side, point)
      await contact(grip, variant, false)
      await release()
    }
  }

  // Hold the local response until the static shape is under the pointer.
  // It must swap to the painted anchor without another pointer event.
  const route = 'https://loie-fixture.invalid/loie/carry-delay.webp'
  let serve
  const pending = new Promise((resolve) => {
    serve = resolve
  })
  await page.route(route, async (handler) => {
    await pending
    await handler.fallback()
  })
  try {
    await reset({ actionSet: { chibi: { lift: { ...sheet, src: './loie/carry-delay.webp' } } } })
    await Promise.all([page.waitForRequest(route), grab(0.28, point)])
    await contact('lift', 'chibi', false)
    serve()
    await playing('lift')
    await contact('lift', 'chibi', true)
    assert.equal((await release()).listeners.observers, 1, 'the contact observer was disconnected')
  } finally {
    serve()
    await page.unroute(route)
  }
  // Metadata is legal, but the decoded width cannot be split into seven cells.
  const broken = { ...sheet, columns: 7, rows: 1, frames: 7 }
  await reset({ actionSet: { chibi: { tug: broken, peek: broken } } })
  await grab(0.71, point)
  await wait('failed sheet released', (s) => s.grip === 'tug' && !s.timers)
  await contact('tug', 'chibi', false)
  await release()
  await page.getByRole('button', { name: 'Peek over edge' }).click()
  await wait('failed peek remains draggable', (s) => s.peek === 'true' && !s.timers)
  await still.waitFor()
  await press(0.71, 0.75)
  await move(point)
  await contact('tug', 'chibi', false)
  await release()
  console.log('PASS host carry anchors, both corner exits and delayed, missing or unusable sheets')
}

export async function checkPerformance(page, { reset, render, grab, release, sample, wait }) {
  const clip = { src: './loie/sequence.webp', columns: 4, rows: 3, frames: 12, fps: 12 }
  const actionSet = {
    classic: { idle: clip, dance: clip },
    chibi: { idle: clip, dance: clip, lift: clip },
  }
  const request = (requestId) => ({ actionSet, action: { name: 'dance', requestId } })
  const playing = (name) => page.locator('.au-companion-performance[data-clip="' + name + '"]').waitFor()
  const result = async (id, status) => {
    await page.waitForFunction((id) => window.results.some((item) => item.requestId === id), id)
    assert.deepEqual(
      await page.evaluate((id) => window.results.filter((item) => item.requestId === id), id),
      [{ requestId: id, name: 'dance', status }],
    )
  }
  const read = () =>
    page.evaluate(() => {
      const el = document.querySelector('.au-companion-performance')
      const canvas = el.getBoundingClientRect()
      const box = document.querySelector('.au-companion-figure').getBoundingClientRect()
      const pixel = el.getContext('2d').getImageData(el.width / 2, el.height / 2, 1, 1).data
      return {
        red: pixel[0],
        alpha: pixel[3],
        center: canvas.left + canvas.width / 2 - box.left - box.width / 2,
        height: canvas.height,
        figureHeight: box.height,
        overflow: document.documentElement.scrollWidth - innerWidth,
        pointer: getComputedStyle(el).pointerEvents,
      }
    })
  const host = { mode: 'inline', variant: 'classic', ...request(1) }
  const initial = await reset(host)
  await playing('dance')
  const image = await read()
  assert.equal(image.alpha, 255)
  assert.equal(image.pointer, 'none')
  assert.ok(Math.abs(image.center) < 1 && image.height === image.figureHeight && image.overflow === 0)
  assert.equal(await page.locator('.au-loie-portrait').isVisible(), false)
  await page.waitForFunction((red) => {
    const el = document.querySelector('.au-companion-performance')
    return el.getContext('2d').getImageData(48, 64, 1, 1).data[0] !== red
  }, image.red)
  const active = await sample()
  assert.equal(active.commits, initial.commits)
  assert.deepEqual(active.figure, initial.figure)
  await render({ ...host, playbackPaused: true })
  const still = await read()
  await pause(270)
  assert.deepEqual(await read(), still)
  assert.equal((await sample()).timers, 0)
  await render(host)
  await result(1, 'finished')
  await playing('idle')
  await reset({ ...request(2), variant: 'chibi' })
  await playing('dance')
  await grab()
  await result(2, 'interrupted')
  await playing('lift')
  await page.keyboard.press('Escape')
  await release()
  await playing('idle')
  await render(request(3))
  await playing('dance')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await result(3, 'interrupted')
  await wait('reduced motion stops all playback', (s) => s.paused === 'true' && !s.timers)
  assert.equal(await page.locator('.au-companion-performance').count(), 0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await playing('idle')
  await reset({ ...request(4), sample: 'plain', motion: true })
  await result(4, 'unavailable')
  await reset({ ...request(5), mode: 'inline', sample: 'performer', variant: 'classic', motion: true })
  await playing('dance')
  const indexed = await read()
  assert.ok([120, 121].includes(indexed.red))
  assert.ok(Math.abs(indexed.center) < 1 && indexed.height === indexed.figureHeight)
  await result(5, 'finished')
  await playing('idle')
  assert.equal(await page.evaluate(() => window.results.length), 5)
  console.log(
    'PASS local WebP pixels, indexed ownership, fixed stage, pause, reduction and drag interruption',
  )
}
