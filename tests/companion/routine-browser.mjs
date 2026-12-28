// Invoked by drag-browser.mjs. Use --routine to play ten real-time 3 s clips.
// Generate small colour cells in the isolated browser, with no real artwork.
import assert from 'node:assert/strict'
import { setTimeout as pause } from 'node:timers/promises'

const full = process.argv.includes('--routine')
const names = Array.from({ length: 10 }, (_, i) => 'routine' + String(i + 1).padStart(2, '0'))
const layout = full
  ? { columns: 6, rows: 4, frames: 24, fps: 8 }
  : { columns: 4, rows: 1, frames: 4, fps: 12 }
const actionSet = {
  chibi: Object.fromEntries(names.map((name) => [name, { src: './loie/' + name + '.webp', ...layout }])),
}

export async function routineSheets(page) {
  const media = await page.evaluate(({ columns, rows, frames }) => {
    const asset = document.createElement('canvas')
    asset.width = columns * 48
    asset.height = rows * 64
    const ctx = asset.getContext('2d')
    return Array.from({ length: 10 }, (_, part) => {
      for (let i = 0; i < frames; i++) {
        ctx.fillStyle = 'rgb(' + (24 + Math.floor((200 * i) / frames)) + ',' + (22 + part * 20) + ',130)'
        ctx.fillRect((i % columns) * 48, Math.floor(i / columns) * 64, 48, 64)
      }
      return asset.toDataURL('image/webp', 1)
    })
  }, layout)
  return media.map((url, i) => {
    assert.match(url, /^data:image\/webp;/)
    return { path: names[i] + '.webp', contents: Buffer.from(url.split(',')[1], 'base64') }
  })
}

export async function checkRoutine(page, { reset, render, sample }) {
  const request = { actionSet, action: { name: 'routine', requestId: 'full-show' } }
  await reset({ actionSet })
  await page.evaluate(() => {
    const surface = document.querySelector('.au-companion-performance')
    const active = new WeakSet()
    const retained = []
    const native = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')
    const stats = (window.showStats = {
      draws: {},
      clips: [],
      loads: [],
      max: 0,
      live: 0,
      gaps: 0,
      ahead: 0,
      start: 0,
      stop: 0,
    })
    window.heldImages = () => retained.filter((ref) => ref.deref()).length
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      ...native,
      set(src) {
        if (src.startsWith('./loie/routine')) {
          retained.push(new WeakRef(this))
          active.add(this)
          stats.loads.push(src.slice(7, -5))
          stats.max = Math.max(stats.max, ++stats.live)
          stats.ahead = Math.max(stats.ahead, stats.loads.length - Object.keys(stats.draws).length)
        } else if (active.delete(this)) stats.live--
        native.set.call(this, src)
      },
    })
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      const out = draw.call(this, image, ...args)
      if (this.canvas === surface && active.has(image)) {
        const part = image.src.split('/').pop().slice(0, -5)
        if (!stats.start) stats.start = performance.now()
        const pixel = this.getImageData(24, 32, 1, 1).data
        if (!pixel[3]) stats.gaps++
        ;(stats.draws[part] ??= []).push(pixel[0])
      }
      return out
    }
    const observer = new MutationObserver((records) => {
      const clip = surface.dataset.clip
      if (clip) stats.clips.push(clip)
      else stats.stop = performance.now()
      if (records.some((record) => record.oldValue === null) && stats.clips.length > 1) stats.gaps++
      if (clip && getComputedStyle(surface.parentElement.querySelector('.au-ca')).display !== 'none')
        stats.gaps++
    })
    observer.observe(surface, { attributeFilter: ['data-clip'], attributeOldValue: true })
    window.endAudit = () => observer.disconnect()
  })
  await render(request)
  await page.waitForFunction(() => window.showStats.clips.length > 0)
  let frozen = 0
  if (full) {
    await render({ ...request, playbackPaused: true })
    const before = await page.evaluate(() => [performance.now(), window.showStats.draws.routine01.length])
    await pause(350)
    const after = await page.evaluate(() => [performance.now(), window.showStats.draws.routine01.length])
    frozen = after[0] - before[0]
    assert.equal(before[1], after[1])
    await render(request)
  }
  const commits = (await sample()).commits
  await page.waitForFunction(() => window.results.some((item) => item.requestId === 'full-show'), null, {
    timeout: 45000,
  })
  const { stats, results } = await page.evaluate(() => {
    window.endAudit()
    return {
      stats: window.showStats,
      results: window.results.filter((item) => item.requestId === 'full-show'),
    }
  })
  assert.deepEqual(results, [{ ...request.action, status: 'finished' }])
  assert.deepEqual(stats.clips, names)
  assert.deepEqual(stats.loads, names)
  for (const name of names)
    assert.ok(new Set(stats.draws[name]).size >= 2, 'actual changing pixels in ' + name)
  assert.equal(stats.gaps, 0)
  assert.ok(stats.max <= 2 && stats.ahead === 1)
  assert.equal(stats.live, 0)
  assert.equal((await sample()).commits, commits)
  const elapsed = Math.round(stats.stop - stats.start - frozen)
  assert.ok(elapsed >= (layout.frames * 10000) / layout.fps - 20, 'routine ended early: ' + elapsed)
  await render({ off: true })
  const cdp = await page.context().newCDPSession(page)
  try {
    let retained
    for (let i = 0; i < 6; i++) {
      await pause(120)
      await cdp.send('HeapProfiler.collectGarbage')
      retained = await page.evaluate(() => window.heldImages())
      if (retained === 0) break
    }
    assert.equal(retained, 0)
    console.log('PASS one show, ten changing segments, no gaps', {
      elapsed,
      maxSheets: stats.max,
      retained,
    })
  } finally {
    await cdp.detach()
  }
}
