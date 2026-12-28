// Usage: node tests/character/motion-browser.mjs artifacts/<trusted-v2-preview>
// Run only against a previously built local preview with both proportions.
// No server, image exports, pixel reads, browser profile reuse or network.
// Metrics cover successful canvas calls and observable resource lifecycle.
// They do not measure display refresh, GPU time, decoded heap or visual quality.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

if (!process.argv[2])
  throw new Error('Usage: node tests/character/motion-browser.mjs artifacts/<trusted-v2-preview>')
const folder = resolve(process.argv[2])
const url = pathToFileURL(join(folder, 'index.html'))
const card = JSON.parse(await readFile(join(folder, 'pack/card.json'), 'utf8'))
const variants = ['chibi', 'classic']
assert.equal(card.schemaVersion, 2)
for (const variant of variants) {
  for (const action of ['idle', 'hello', 'guard', 'equip', 'sleep']) {
    assert.ok(
      card.motion?.[variant]?.[action],
      'This test requires both variants and all five core clips',
    )
  }
}
const executablePath = process.env.AU_HEADLESS_SHELL
if (executablePath)
  assert.match(basename(executablePath), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)

// Observe only the companion canvas, its detached PNG sheets and its
// intersection observer. No native method is simulated, throttled or skipped.
function instrument() {
  const frames = []
  const canvases = new Set()
  const seen = new WeakSet()
  const tracked = new WeakSet()
  const sheets = new WeakMap()
  let live = 0,
    peak = 0,
    loads = 0,
    releases = 0,
    observers = 0,
    invalid = 0
  const asset =
    /\/pack\/motion\/(chibi|classic)-(idle|guard|equip|sleep|hello|saved|invalid|disabled|peek|lift|tug)\.png$/
  const NativeImage = window.Image
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')
  window.Image = new Proxy(NativeImage, {
    construct(target, args) {
      const image = Reflect.construct(target, args)
      const remove = image.removeAttribute
      Object.defineProperty(image, 'src', {
        configurable: true,
        get: src.get,
        set(value) {
          const parts = asset.exec(value)
          if (parts && !sheets.has(this)) {
            sheets.set(this, { variant: parts[1], clip: parts[2] })
            peak = Math.max(++live, peak)
            loads++
          }
          src.set.call(this, value)
          if (value === '' && this.getAttribute('src') === '' && sheets.delete(this)) {
            releases++
            live--
          }
        },
      })
      image.removeAttribute = function (key) {
        const result = remove.call(this, key)
        if (key === 'src' && !this.hasAttribute('src') && sheets.delete(this)) {
          releases++
          live--
        }
        return result
      }
      return image
    },
  })
  const draw = CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage = function (...args) {
    const result = draw.apply(this, args)
    const canvas = this.canvas
    if (!canvas?.classList?.contains('au-companion-atlas')) return result
    if (!seen.has(canvas)) {
      seen.add(canvas)
      canvases.add(new WeakRef(canvas))
    }
    const [image, x, y, w, h, dx, dy, dw, dh] = args
    const info = sheets.get(image)
    if (
      !info ||
      !canvas.isConnected ||
      !w ||
      !h ||
      x < 0 ||
      y < 0 ||
      x + w > image.naturalWidth ||
      y + h > image.naturalHeight ||
      x % w ||
      y % h ||
      image.naturalWidth % w ||
      image.naturalHeight % h ||
      dx !== 0 ||
      dy !== 0 ||
      dw !== w ||
      dh !== h ||
      canvas.width !== w ||
      canvas.height !== h
    ) {
      invalid++
    } else {
      frames.push({
        ...info,
        time: performance.now(),
        frame: (y / h) * (image.naturalWidth / w) + x / w,
        columns: image.naturalWidth / w,
        rows: image.naturalHeight / h,
      })
    }
    return result
  }
  const io = IntersectionObserver.prototype
  const watch = io.observe,
    disconnect = io.disconnect
  io.observe = function (node) {
    const result = watch.call(this, node)
    if (node.classList.contains('au-companion') && !tracked.has(this)) {
      tracked.add(this)
      observers++
    }
    return result
  }
  io.disconnect = function () {
    const result = disconnect.call(this)
    if (tracked.delete(this)) observers--
    return result
  }
  window.motionSample = (since) => ({
    count: frames.length,
    live,
    peak,
    loads,
    releases,
    observers,
    invalid,
    orphaned: [...canvases].filter((ref) => {
      const node = ref.deref()
      return node && !node.isConnected && (node.width || node.height)
    }).length,
    frames: since === undefined ? undefined : frames.slice(since),
  })
}

const samples = { playback: [], stopped: [], layouts: [] }
const round = (n) => Math.round(n * 100) / 100
function summarize(frames, variant, clip, reverse = false) {
  const sheet = card.motion[variant][clip]
  const rows = frames.filter((row) => row.variant === variant && row.clip === clip)
  assert.ok(rows.length >= 2, variant + ' ' + clip + ' did not advance')
  const gaps = rows.slice(1).map((row, index) => row.time - rows[index].time)
  const duration = rows.at(-1).time - rows[0].time
  gaps.sort((a, b) => a - b)
  const indices = rows.map((row) => row.frame)
  if (clip === 'equip') {
    assert.ok(
      indices.every((n, i) => !i || (reverse ? n <= indices[i - 1] : n >= indices[i - 1])),
      'Non-monotonic armor transition',
    )
    assert.equal(indices[0], reverse ? sheet.frames - 1 : 0)
    assert.ok(new Set(indices).size >= 2)
  }
  samples.playback.push({
    variant,
    clip,
    direction: reverse ? 'reverse' : 'forward',
    targetFps: sheet.fps,
    draws: rows.length,
    distinctCells: new Set(indices).size,
    first: indices[0],
    last: indices.at(-1),
    spanMs: round(duration),
    drawsPerSecond: round(((rows.length - 1) * 1000) / duration),
    p95GapMs: round(gaps[Math.ceil(gaps.length * 0.95) - 1]),
  })
}

async function check(context) {
  const page = context.pages()[0]
  const failures = []
  page.setDefaultTimeout(6500)
  const root = new URL('.', url).href
  page.on('request', (req) => {
    const path = req.url()
    if (
      !path.startsWith('data:') &&
      !path.startsWith(root + 'pack/') &&
      !['index.html', 'character.js', 'character.css'].some((file) => path === root + file)
    )
      failures.push('unexpected request: ' + new URL(path).protocol)
  })
  page.on('pageerror', (err) => failures.push('pageerror: ' + err.name))
  page.on('console', (message) => {
    if (message.type() === 'error') failures.push('console error')
  })
  await page.addInitScript(instrument)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const pet = page.locator('.au-companion')
  const portrait = pet.locator('.au-companion-portrait')
  const figure = pet.locator('.au-companion-figure')
  const motion = pet.locator('.au-companion-atlas')
  const selected = (variant) => page.locator('.au-companion[data-variant="' + variant + '"]').waitFor()
  const clip = async (name) => {
    const layer = pet.locator('.au-companion-atlas[data-clip="' + name + '"]')
    await layer.waitFor({ timeout: 11000 })
    assert.ok(
      await layer.evaluate(
        (node) =>
          node.width > 0 &&
          node.height > 0 &&
          getComputedStyle(node).opacity === '1' &&
          getComputedStyle(node).pointerEvents === 'none',
      ),
      'The sampled sheet must be visible and must not intercept input',
    )
    // A cached transition may start before React has attached the new
    // portrait. Wait for that fallback independently of the first canvas draw.
    assert.ok(
      await portrait.evaluate(async (img) => {
        await img.decode()
        return img.naturalWidth > 0 && getComputedStyle(img).opacity === '0'
      }),
      'The underlying still must load and remain hidden behind the active sheet',
    )
  }
  const read = (since) => page.evaluate((start) => window.motionSample(start), since)
  const mark = async () => (await read()).count
  const quiet = async (label, { sleep = false, unmounted = false, collapsed = false } = {}) => {
    if (!sleep) await motion.waitFor({ state: 'detached' })
    if (!unmounted && !collapsed && !sleep) {
      assert.ok(
        await portrait.evaluate(async (img) => {
          await img.decode()
          return img.naturalWidth > 0 && getComputedStyle(img).opacity === '1'
        }),
        label + ' did not restore the static portrait',
      )
    }
    const before = await read()
    await pause(480)
    const after = await read()
    samples.stopped.push({
      label,
      windowMs: 480,
      draws: after.count - before.count,
      live: after.live,
      observers: after.observers,
    })
    assert.equal(after.count, before.count, label + ' did not stop drawing')
    assert.equal(after.live, 0, label + ' retained atlas sources')
    assert.equal(after.observers, unmounted ? 0 : 1, label + ' observer count')
    assert.equal(after.orphaned, 0, label + ' left allocated detached canvases')
  }
  const center = () => pet.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const setVariant = async (variant) => {
    await page
      .locator('.portrait-options .au-segmented button')
      .nth(variant === 'chibi' ? 0 : 1)
      .click()
    await selected(variant)
    await center()
    await clip('idle')
  }

  await page.goto(url.href)
  await center()
  await selected('classic')
  await clip('idle')
  for (const variant of variants) {
    await setVariant(variant)
    await clip('idle')
    const track = card.motion[variant]
    const idleStart = await mark()
    await pause((1000 * (track.idle.frames + 2)) / track.idle.fps)
    const idle = (await read(idleStart)).frames
    assert.ok(idle.every((row) => row.variant === variant && row.clip === 'idle'))
    const frames = idle.map((row) => row.frame)
    assert.ok(
      frames.some((n, i) => i > 0 && n < frames[i - 1]),
      'Idle did not loop',
    )
    summarize(idle, variant, 'idle')
    const helloStart = await mark()
    await button('打招呼').click()
    await clip('hello')
    await clip('idle')
    summarize((await read(helloStart)).frames, variant, 'hello')
    const equipStart = await mark()
    await button('变身机甲').click()
    await clip('equip')
    await clip('guard')
    summarize((await read(equipStart)).frames, variant, 'equip')
    const guardStart = await mark()
    await button('打招呼').click()
    await pet.locator('.au-companion-speech').waitFor()
    await pause(1250)
    const guard = (await read(guardStart)).frames
    assert.ok(
      guard.every((x) => x.clip === 'guard'),
      'Armor changed to the ordinary outfit during a greeting',
    )
    summarize(guard, variant, 'guard')
    const reverseStart = await mark()
    await button('解除机甲').click()
    await clip('equip')
    await clip('idle')
    summarize((await read(reverseStart)).frames, variant, 'equip', true)
    const sleepStart = await mark()
    await button('休眠').click()
    await clip('sleep')
    await quiet('sleep-' + variant, { sleep: true })
    const asleep = (await read(sleepStart)).frames.filter((row) => row.clip === 'sleep')
    assert.deepEqual(
      asleep.map((row) => row.frame),
      [track.sleep.frames - 1],
    )
    await figure.click()
    await clip('idle')
    console.log('playback checked', variant)
  }

  await button('暂停动作').click()
  await quiet('manual pause')
  await button('播放动作').click()
  await clip('idle')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await quiet('system reduced motion')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await clip('idle')
  await button('悬浮桌宠').click()
  for (const variant of variants) {
    const track = card.motion[variant]
    if (!track.lift || !track.tug) continue
    await setVariant(variant)
    const modes = page.getByRole('radiogroup', { name: '拖拽姿态' })
    const holds = [
      ['自动', 'lift', 0.32],
      ['自动', 'tug', 0.71],
      ['牵手', 'lift', 0.71],
      ['提袖', 'tug', 0.32],
    ]
    for (const [mode, pose, fraction] of holds) {
      await modes.getByRole('radio', { name: mode }).click()
      const before = await mark()
      const box = await figure.boundingBox()
      await page.mouse.move(box.x + box.width * fraction, box.y + box.height * 0.49)
      await page.mouse.down()
      await page.mouse.move(541, 344, { steps: 12 })
      await clip(pose)
      await pause(Math.max(470, 3000 / track[pose].fps))
      const grip = await pet.locator('.au-companion-grip').boundingBox()
      assert.ok(Math.hypot(grip.x + grip.width / 2 - 541, grip.y + grip.height / 2 - 344) < 1)
      const held = await read(before)
      assert.ok(held.frames.filter((row) => row.clip === pose).length >= 2)
      assert.equal(await pet.getAttribute('data-grip'), pose)
      if (mode === '提袖') await page.keyboard.press('Escape')
      await page.mouse.up()
      await clip('idle')
      await page.locator('.au-companion[data-settling]').waitFor({ state: 'detached' })
      assert.equal(await pet.getAttribute('data-reaction'), null)
      assert.equal(await pet.getAttribute('data-grip'), null)
    }
    await modes.getByRole('radio', { name: '自动' }).click()
    console.log(
      'PASS both grip tracks, pointer alignment, fixed overrides, no accidental click, Escape',
      variant,
    )
  }
  if (card.motion?.classic?.peek && card.motion?.chibi?.peek) {
    const { width, height } = page.viewportSize()
    const drop = async (x, y) => {
      const r = await figure.boundingBox()
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2)
      await page.mouse.down()
      await page.mouse.move(x, y, { steps: 8 })
      await page.mouse.up()
    }
    for (const variant of variants) {
      await setVariant(variant)
      await clip('idle')
      await drop(14, height / 2)
      assert.equal(await pet.getAttribute('data-peek'), null)
      assert.equal(await pet.getAttribute('data-reaction'), null)
      for (const side of ['right', 'left']) {
        const before = await mark()
        await drop(side === 'left' ? 20 : width - 20, height - 24)
        await clip('peek')
        await page.mouse.move(width / 2, height / 2)
        await pause(520)
        const docked = await figure.boundingBox()
        assert.ok(Math.abs(docked.y + docked.height - height) < 1)
        assert.ok(Math.abs(side === 'left' ? docked.x : width - docked.x - docked.width) < 1)
        assert.equal(await pet.locator('.au-companion-controls').count(), 0)
        assert.equal(await pet.locator('.au-companion-minimize').isVisible(), false)
        assert.ok(
          await figure.evaluate((el) => {
            const b = el.getBoundingClientRect()
            return !el.contains(document.elementFromPoint(b.left + b.width / 2, b.top + 4))
          }),
          'transparent top of the peek must pass clicks to the page',
        )
        summarize((await read(before)).frames, variant, 'peek')
        await figure.hover()
        assert.deepEqual(await figure.boundingBox(), docked)
        await pet.locator('.au-companion-minimize').waitFor()
        if (side === 'right') await figure.click()
        else await figure.press('Escape')
        await clip('idle')
        assert.equal(await pet.getAttribute('data-reaction'), null)
        // Re-enter and pull out without the click/keyboard shortcut.
        await drop(side === 'left' ? 20 : width - 20, height - 24)
        await clip('peek')
        const corner = await figure.boundingBox()
        await page.mouse.move(
          corner.x + corner.width * (side === 'left' ? 0.3 : 0.7),
          corner.y + corner.height * 0.73,
        )
        await page.mouse.down()
        await page.mouse.move(553, 319, { steps: 6 })
        const pose = side === 'left' ? 'lift' : 'tug'
        const track = card.motion[variant]
        await clip(track[pose] ? pose : track.lift ? 'lift' : track.tug ? 'tug' : 'idle')
        assert.equal(await pet.getAttribute('data-dragging'), 'true')
        assert.equal(await pet.getAttribute('data-peek'), null)
        await page.mouse.up()
        await clip('idle')
        await page.locator('.au-companion[data-settling]').waitFor({ state: 'detached' })
        assert.equal(await pet.getAttribute('data-reaction'), null)
      }
    }
    console.log(
      'PASS two proportions, both corner drops, direct pull out, click-through, hover, return, Escape',
    )
  }
  await figure.hover()
  await button('收起桌宠').click()
  await quiet('minimized', { collapsed: true })
  await button('展开桌宠').click()
  await clip('idle')
  await button('放回卡片').click()
  for (let n = 0; n < 4; n++) {
    await button('暂停动作').click()
    await button('播放动作').click()
    await button('变身机甲').click()
    await button('解除机甲').click()
  }
  await clip('idle')
  for (let n = 0; n < 10; n++) {
    await button('关闭桌宠').click()
    await pet.waitFor({ state: 'detached' })
    await button('开启桌宠').click()
    if (n % 2 === 0) await clip('idle')
  }
  await button('关闭桌宠').click()
  await quiet('unmounted after ten cycles', { unmounted: true })
  await button('开启桌宠').click()
  await clip('idle')

  await page.setViewportSize({ width: 320, height: 440 })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  assert.ok(
    await pet.evaluate((el) => el.getBoundingClientRect().top > innerHeight),
    'Test precondition: portrait must be fully offscreen',
  )
  await quiet('offscreen')
  await center()
  await clip('idle')
  await page.setViewportSize({ width: 320, height: 860 })
  for (const lang of ['zh-CN', 'en-US']) {
    if (lang === 'en-US') {
      await button('切换到英文').click()
      await button('Dark mode').click()
    }
    await page.locator('.studio-meta .au-segmented button').last().click()
    for (const variant of variants) {
      await setVariant(variant)
      const diagnostic = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll('button,input')].filter(
          (el) => el.getClientRects().length,
        )
        const misses = []
        nodes.forEach((el, index) => {
          el.scrollIntoView({ block: 'center', behavior: 'instant' })
          const r = el.getBoundingClientRect()
          if (
            r.left < -0.5 ||
            r.right > innerWidth + 0.5 ||
            r.width < 24 ||
            r.height < 24 ||
            ![0.25, 0.5, 0.75].every((f) =>
              el.contains(document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2)),
            )
          )
            misses.push(index)
        })
        const root = document.querySelector('.character-studio')
        return {
          misses,
          targets: nodes.length,
          overflow: document.documentElement.scrollWidth - innerWidth,
          lang: root.lang,
          size: root.dataset.size,
          mode: root.dataset.mode,
        }
      })
      assert.equal(diagnostic.lang, lang)
      assert.equal(diagnostic.size, 'large')
      assert.equal(diagnostic.overflow, 0)
      assert.deepEqual(diagnostic.misses, [])
      await center()
      await clip('idle')
      await figure.click()
      await clip('hello')
      const bubble = pet.locator('.au-companion-speech')
      await bubble.waitFor()
      const layout = await bubble.evaluate((el) => {
        const b = el.getBoundingClientRect()
        const image = el.parentElement.getBoundingClientRect()
        const copy = el.querySelector('span')
        return {
          characters: copy.textContent.length,
          clipped: copy.scrollHeight > copy.clientHeight + 1,
          inside: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight,
          above: b.bottom <= image.top,
        }
      })
      samples.layouts.push({ variant, width: 320, ...diagnostic, ...layout })
      assert.equal(layout.characters, card.replies.hello[lang === 'zh-CN' ? 0 : 1].length)
      assert.ok(layout.inside && layout.above && !layout.clipped, 'Reply clipped or obscuring portrait')
    }
  }
  await button('Hide').click()
  await quiet('final unmount', { unmounted: true })
  const { frames, ...totals } = await read(0)
  samples.totals = totals
  for (const row of frames) {
    const spec = card.motion[row.variant][row.clip]
    assert.ok(
      row.frame >= 0 && row.frame < spec.frames && row.columns === spec.columns && row.rows === spec.rows,
      'Sheet crop is inconsistent with its declared grid',
    )
  }
  assert.equal(totals.invalid, 0)
  assert.equal(totals.live, 0)
  assert.equal(totals.loads, totals.releases)
  assert.ok(totals.peak <= 2, 'More than two attached atlas sources')
  assert.deepEqual(failures, [])
}

const profile = await mkdtemp(join(tmpdir(), 'au-motion-check-'))
const processes = () =>
  process.platform === 'win32'
    ? []
    : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((line) => line.includes('--user-data-dir=' + profile))
        .map((line) => Number(line.trim().split(/\s+/)[0]))
let context
try {
  console.log(new Date().toISOString(), process.pid, profile, 'offline file URL, pipe, no listening port')
  context = await chromium.launchPersistentContext(profile, {
    headless: true,
    executablePath,
    offline: true,
    serviceWorkers: 'block',
    viewport: { width: 1440, height: 970 },
    reducedMotion: 'no-preference',
  })
  console.log(context.browser().version(), processes())
  await check(context)
  console.log('PASS motion playback, lifecycle and narrow layouts')
} finally {
  console.log(JSON.stringify(samples))
  await context?.close()
  if (process.platform !== 'win32')
    for (const delay of [200, 500]) {
      await pause(delay)
      assert.deepEqual(processes(), [])
    }
  await rm(profile, { recursive: true, force: true })
  console.log(
    'Removed isolated profile. Draw calls and released sources do not measure GPU or heap reclamation.',
  )
}
