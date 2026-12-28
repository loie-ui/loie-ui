// Runs inside the isolated drag fixture. The final cell is a distinct red
// tone, so a stopped timer on the first frame cannot pass as a covered face.
import assert from 'node:assert/strict'
import { setTimeout as pause } from 'node:timers/promises'

export async function checkAmbient(page, { reset, render, wait, sample }) {
  const clip = { src: './loie/sequence.webp', columns: 4, rows: 3, frames: 12, fps: 12 }
  const setup = {
    actionSet: {
      chibi: {
        idle: clip,
        password: clip,
        ribbon: { ...clip, src: './loie/carry.webp' },
        typing: clip,
        error: clip,
        info: clip,
        warning: clip,
        success: clip,
      },
    },
    idleRotation: { minDelay: 3000, maxDelay: 3000 },
  }
  const playing = (name) =>
    page.locator('.au-companion-performance[data-clip="' + name + '"]').waitFor({ timeout: 6000 })
  const emit = (...signals) => page.evaluate((list) => window.signals(list), signals)
  const red = () =>
    page
      .locator('.au-companion-performance')
      .evaluate((canvas) => canvas.getContext('2d').getImageData(48, 64, 1, 1).data[0])
  await page.evaluate(() => {
    const sheets = []
    const native = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      ...native,
      set(value) {
        if (value.startsWith('./loie/')) sheets.push(new WeakRef(this))
        native.set.call(this, value)
      },
    })
    window.sheetRetention = () => ({
      loaded: sheets.length,
      live: sheets.filter((ref) => ref.deref()).length,
    })
  })
  await reset(setup)
  await playing('idle')
  const start = await sample()
  await playing('ribbon')
  assert.equal((await sample()).commits, start.commits, 'rotation must not render React')
  await emit('info', 'error', 'warning')
  await playing('error')
  assert.equal((await sample()).reaction, 'error')
  await emit('success')
  await playing('success')
  assert.equal((await sample()).reaction, 'success')

  await page.evaluate(() => {
    const input = document.createElement('input')
    input.id = 'sensitive'
    input.type = 'password'
    input.readOnly = true
    document.getElementById('scope').append(input)
    window.privateReads = 0
    Object.defineProperty(input, 'value', {
      get() {
        window.privateReads++
        return ''
      },
    })
    input.focus()
  })
  await playing('password')
  const hold = await wait('password last frame', (s) => s.timers === 0 && !s.reaction)
  const last = await red()
  assert.ok(last > 210, 'expected the final cell')
  await page.evaluate(() => {
    const input = document.getElementById('sensitive')
    input.type = 'text'
    const trap = {
      get() {
        window.privateReads++
        return ''
      },
    }
    for (let i = 0; i < 100; i++) {
      input.dispatchEvent(Object.defineProperty(new InputEvent('input', { bubbles: true }), 'data', trap))
      input.dispatchEvent(
        Object.defineProperty(new KeyboardEvent('keydown', { bubbles: true }), 'key', trap),
      )
    }
  })
  await emit('info')
  await pause(160)
  assert.equal(await red(), last)
  assert.equal((await sample()).commits, hold.commits)
  assert.equal(await page.evaluate(() => window.privateReads), 0)
  await page.focus('#draft')
  await playing('idle')
  await render({ ...setup, playbackPaused: true })
  await wait('no rotation timer while paused', (state) => state.timers === 0)
  await render(setup)
  await wait('idle frame and one fresh quiet interval', (state) => state.timers === 2)
  console.log('PASS ambient rotation, priority, last-frame hold, password reveal, blur and pause')
  await render({ off: true })
  const session = await page.context().newCDPSession(page)
  try {
    let retained
    for (let attempt = 0; attempt < 6; attempt++) {
      await pause(120)
      await session.send('HeapProfiler.collectGarbage')
      retained = await page.evaluate(() => window.sheetRetention())
      if (!retained.live) break
    }
    assert.ok(retained.loaded >= 2)
    assert.equal(retained.live, 0, 'Detached images kept after the idle player was disposed')
    console.log('PASS ambient image release', retained)
  } finally {
    await session.detach()
  }
}
