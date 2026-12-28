// Run node tests/companion/drag-browser.mjs. Uses an isolated Playwright
// Headless Shell, source modules and in-memory fixtures. No page server or external assets.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { build, stop } from 'esbuild'
import { chromium } from 'playwright'
import { artAssets, openFixture } from './art-fixture.mjs'
import { checkCarry, checkPerformance, actionSheet } from './performance-browser.mjs'
import { checkAmbient } from './ambient-browser.mjs'
import { checkRoutine, routineSheets } from './routine-browser.mjs'

// No executable override means Playwright selects its matching bundled Headless Shell.
const shell = process.env.AU_HEADLESS_SHELL
if (shell)
  assert.match(basename(await realpath(shell)), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
const view = { width: 960, height: 700 }
const project = fileURLToPath(new URL('../../', import.meta.url))
const app = `
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { Profiler, StrictMode } from 'react'
import { ThemeProvider } from './packages/ui/src/provider'
import { DeskCompanion, notifyCompanion } from './packages/ui/src/companion'
import { notifyCompanionFrom } from './packages/ui/src/companion/events'
import './packages/ui/src/base.css'
import './packages/ui/src/companion/companion.css'
import './packages/ui/src/companion/art.css'

const target = document.getElementById('scope')
window.signals = events=>events.forEach(event=>notifyCompanionFrom(document.getElementById('draft'),event))
const root = createRoot(document.getElementById('root'))
window.commits = 0
window.storm = () => {
  for (let i = 0; i < 10000; i++) notifyCompanion(target, 'invalid')
}
// A two-frame square changes colour each tick. Each action has its own
// colour pair, so both switching the clip and actually drawing it are checked.
function clip(red) {
  const palette = new Uint8Array(1024)
  palette.set([red, 105, 137, 255, red + 1, 105, 137, 255], 4)
  const indices = new Uint8Array(48 * 64 * 2)
  for (let frame = 0; frame < 2; frame++)
    for (let y = 20; y < 44; y++)
      indices.fill(frame + 1, (frame * 64 + y) * 48 + 12, (frame * 64 + y) * 48 + 36)
  return { width: 48, height: 64, frames: 2, fps: 12, palette, indices }
}
const portrait = (red) => ({ width: 1, height: 1, pixels: Uint8Array.of(red, 90, 140, 255) })
const makeSkin = (id) => {
  if (!id) return
  const skin = {
    kind: 'pixels',
    id,
    name: 'Paper',
    chibi: portrait(11),
    classic: portrait(23),
  }
  if (id === 'plain') return skin
  skin.mecha = portrait(89)
  if (id === 'classic-only') return skin
  skin.mechaChibi = portrait(63)
  if (id === 'static') return skin
  const track = (variant) => ({
    idle: clip(20),
    guard: clip(100),
    ...(id === 'performer' ? { dance: clip(120), typing: clip(140) } : {}),
    ...(id === 'both' || id === 'all' || (id === 'split' && variant === 'chibi')
      ? { lift: clip(40) }
      : {}),
    ...(id === 'both' || id === 'all' || (id === 'split' && variant === 'classic')
      ? { tug: clip(60) }
      : {}),
    ...(id === 'all' || id === 'legacy' ? { peek: clip(80) } : {}),
  })
  return { ...skin, motion: { chibi: track('chibi'), classic: track('classic') } }
}
const skins = new Map(['plain','classic-only','static', 'legacy', 'both', 'split', 'all', 'performer'].map((id) => [id, makeSkin(id)]))
window.results = []
window.render = (options = {}) => {
  const { off, sample, ...props } = options
  flushSync(() =>
    root.render(
      off ? null : (
        <StrictMode>
          <Profiler id="drag" onRender={() => window.commits++}>
            <ThemeProvider locale="en-US">
              <DeskCompanion mode="floating" scope={target} skin={skins.get(sample)}
                onActionEnd={result=>window.results.push(result)} {...props} />
            </ThemeProvider>
          </Profiler>
        </StrictMode>
      ),
    ),
  )
}
window.render()
`
const bundle = await build({
  ...artAssets,
  stdin: { contents: app, resolveDir: project, loader: 'tsx' },
  absWorkingDir: project,
  jsx: 'automatic',
  // Profiling must stay active even when the caller exports NODE_ENV.
  define: { 'process.env.NODE_ENV': '"development"' },
  bundle: true,
  write: false,
  metafile: true,
  outdir: 'in-memory',
}).finally(stop)
assert.ok(Object.hasOwn(bundle.metafile.inputs, 'packages/ui/src/companion/drag.ts'))
const source = (ext) => bundle.outputFiles.find((file) => file.path.endsWith(ext)).text

function browserProcesses() {
  if (process.platform === 'win32') return []
  const rows = execFileSync('ps', ['-axo', 'pid=,ppid=,comm='], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .map((row) => row.trim().split(/\s+/))
  const owned = new Set([process.pid])
  for (const parent of owned)
    for (const [pid, ppid] of rows)
      if (Number(ppid) === parent && Number(pid) !== process.pid) owned.add(Number(pid))
  owned.delete(process.pid)
  return [...owned].filter((pid) =>
    rows.some(([id, , ...name]) => Number(id) === pid && /headless[-_]shell/.test(name.join(' '))),
  )
}
function running(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    if (error.code !== 'ESRCH') throw error
    return false
  }
}
async function run(check) {
  const profile = await mkdtemp(join(tmpdir(), 'au-drag-'))
  const tracked = new Set()
  let context
  const interrupt = () => {
    process.exitCode = 1
    void context?.close().catch(() => {})
  }
  process.once('SIGTERM', interrupt)
  process.once('SIGINT', interrupt)
  try {
    context = await chromium.launchPersistentContext(profile, {
      headless: true,
      executablePath: shell,
      offline: true,
      serviceWorkers: 'block',
      acceptDownloads: false,
      hasTouch: true,
      viewport: view,
      handleSIGINT: false,
      handleSIGTERM: false,
      timeout: 15000,
    })
    for (const pid of browserProcesses()) tracked.add(pid)
    console.log(new Date().toISOString(), 'Node', process.pid, profile, 'pipe', [...tracked])
    const failures = []
    const page = context.pages()[0]
    page.setDefaultTimeout(4000)
    page.on('pageerror', (e) => failures.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') failures.push(msg.text())
    })
    const carry = await actionSheet(page, true)
    await openFixture(
      page,
      profile,
      bundle,
      '<div id="scope"><input id="draft" value="keep"></div><div id="root"></div>',
      failures,
      [
        await actionSheet(page),
        carry,
        { ...carry, path: 'carry-delay.webp' },
        ...(await routineSheets(page)),
      ],
    )
    await page.evaluate(instrument)
    await page.addScriptTag({ content: source('.js') })
    await check(page)
    assert.deepEqual(failures, [])
  } finally {
    process.removeListener('SIGTERM', interrupt)
    process.removeListener('SIGINT', interrupt)
    try {
      for (const pid of browserProcesses()) tracked.add(pid)
    } finally {
      await context?.close()
      let remaining
      for (let i = 0; i < 2; i++) {
        await pause(350)
        remaining = [...tracked].filter(running)
        console.log('Closed', i + 1, remaining)
      }
      assert.deepEqual(remaining, [], 'A browser process is still using the isolated profile')
      await rm(profile, { recursive: true, force: true })
    }
  }
}

// Observe actual scheduling and native subscriptions, without replacing the
// clock, pointer capture, intersection detection or the React dispatcher.
function instrument() {
  const events = { capture: 0, loss: 0, cancelled: 0, clicks: 0, bubble: 0, primary: [], extra: 0 }
  const pointers = new Set()
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.target.closest('.au-companion-figure')) return
      pointers.add(e.pointerId)
      if (e.isPrimary) events.primary = [...events.primary.slice(-1), e.pointerType]
      else events.extra++
      if (e.isPrimary && e.pointerType === 'mouse') window.mouseId = e.pointerId
    },
    true,
  )
  document.addEventListener('gotpointercapture', () => events.capture++, true)
  document.addEventListener('lostpointercapture', () => events.loss++, true)
  document.addEventListener('pointercancel', () => events.cancelled++, true)
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('.au-companion-figure')) events.clicks++
    },
    true,
  )
  document.addEventListener('click', (e) => {
    if (e.target.closest('.au-companion-figure')) events.bubble++
  })

  const listeners = { gesture: 0, scope: 0, button: 0, observers: 0, visibility: 0, motion: 0 }
  const group = (target, type) => {
    if (
      (target === document && type === 'keydown') ||
      (target === window && ['blur', 'resize'].includes(type))
    )
      return 'gesture'
    if (target === document && type === 'visibilitychange') return 'visibility'
    if (target instanceof MediaQueryList && type === 'change') return 'motion'
    if (target.id === 'scope') return 'scope'
    if (target.classList?.contains('au-companion-figure') && /pointer|keydown/.test(type)) return 'button'
  }
  // Count by target, callback, capture and event so a remove with the wrong
  // handler or capture flag cannot mask a leaked listener.
  const records = new WeakMap()
  for (const op of ['addEventListener', 'removeEventListener']) {
    const native = EventTarget.prototype[op]
    EventTarget.prototype[op] = function (type, listener, options) {
      const result = native.call(this, type, listener, options)
      const key = group(this, type)
      if (!key) return result
      const channel = type + '-' + (typeof options === 'boolean' ? options : !!options?.capture)
      if (!records.has(this)) records.set(this, new Map())
      const target = records.get(this)
      if (!target.has(channel)) target.set(channel, new Set())
      const bucket = target.get(channel)
      if (op === 'addEventListener' && !bucket.has(listener)) {
        bucket.add(listener)
        listeners[key]++
      } else if (op === 'removeEventListener' && bucket.delete(listener)) listeners[key]--
      return result
    }
  }
  const observers = new WeakSet()
  for (const [prototype, selector] of [
    [IntersectionObserver.prototype, 'au-companion'],
    [MutationObserver.prototype, 'au-companion-body'],
  ]) {
    const { observe, disconnect } = prototype
    prototype.observe = function (el, ...options) {
      const result = observe.call(this, el, ...options)
      if (el.classList?.contains(selector) && !observers.has(this)) {
        observers.add(this)
        listeners.observers++
      }
      return result
    }
    prototype.disconnect = function () {
      const result = disconnect.call(this)
      if (observers.delete(this)) listeners.observers--
      return result
    }
  }

  const raf = new Set(),
    timers = new Set()
  const request = window.requestAnimationFrame.bind(window),
    cancel = window.cancelAnimationFrame.bind(window)
  const later = window.setTimeout.bind(window),
    clear = window.clearTimeout.bind(window)
  let peak = 0,
    draws = 0,
    orphaned = 0
  const colors = new Set()
  const painted = new WeakSet(),
    surfaces = []
  window.requestAnimationFrame = (fn) => {
    const id = request((t) => {
      raf.delete(id)
      fn(t)
    })
    raf.add(id)
    peak = Math.max(peak, raf.size)
    return id
  }
  window.cancelAnimationFrame = (id) => {
    raf.delete(id)
    cancel(id)
  }
  window.setTimeout = (fn, timeout, ...args) => {
    if (typeof fn !== 'function') return later(fn, timeout, ...args)
    const id = later(() => {
      timers.delete(id)
      fn.apply(window, args)
    }, timeout)
    timers.add(id)
    return id
  }
  window.clearTimeout = (id) => {
    timers.delete(id)
    clear(id)
  }
  const put = CanvasRenderingContext2D.prototype.putImageData
  CanvasRenderingContext2D.prototype.putImageData = function (image, ...args) {
    const result = put.call(this, image, ...args)
    if (!painted.has(this.canvas)) {
      painted.add(this.canvas)
      surfaces.push(new WeakRef(this.canvas))
    }
    if (this.canvas.classList.contains('au-companion-indexed')) {
      if (!this.canvas.isConnected) orphaned++
      draws++
      colors.add(image.data[(32 * 48 + 24) * 4])
    }
    return result
  }
  window.resetColors = () => colors.clear()
  window.audit = () => {
    const panel = document.querySelector('.au-companion')
    const button = panel?.querySelector('.au-companion-figure')
    const rect = (el) => {
      if (!el) return null
      const { x, y, width, height } = el.getBoundingClientRect()
      return { x, y, width, height }
    }
    return {
      ...panel?.dataset,
      box: rect(panel),
      figure: rect(button),
      center: rect(panel?.querySelector('.au-companion-grip')),
      description: button?.getAttribute('aria-description'),
      clip: panel?.querySelector('.au-companion-indexed')?.dataset.clip,
      captured: [...pointers].filter((id) => button?.hasPointerCapture(id)),
      transforms: [
        panel,
        ...(panel?.querySelectorAll('.au-companion-body,.au-companion-grip,.au-companion-cord') ?? []),
      ].filter((el) => el?.style.transform || el?.style.transformOrigin).length,
      commits: window.commits,
      listeners,
      events,
      frames: raf.size,
      peak,
      timers: timers.size,
      draws,
      colors: [...colors],
      orphaned,
      retained: surfaces.filter((ref) => {
        const canvas = ref.deref()
        return canvas && !canvas.isConnected && (canvas.width || canvas.height)
      }).length,
    }
  }
}

const midpoint = (box, fraction = 0.5, y = 0.55) => ({
  x: Math.round(box.x + box.width * fraction),
  y: Math.round(box.y + box.height * y),
})
const neutral = (s) =>
  s.action === 'idle' &&
  !s.grip &&
  !s.settling &&
  !s.frames &&
  !s.transforms &&
  !s.listeners.gesture &&
  !s.captured.length
function fixture(page) {
  const sample = () => page.evaluate(() => window.audit())
  async function wait(label, accept) {
    const deadline = Date.now() + 4000
    let state
    do {
      state = await sample()
      if (accept(state)) return state
      await pause(12)
    } while (Date.now() < deadline)
    const { action, grip, clip, box, settling, frames, timers, listeners, captured } = state
    assert.fail(
      'Timed out waiting for ' +
        label +
        ' · ' +
        JSON.stringify({ action, grip, clip, box, settling, frames, timers, listeners, captured }),
    )
  }
  async function render(options = {}) {
    await page.evaluate((opts) => window.render(opts), options)
    if (options.off) return wait('unmounted', (s) => !s.box && !s.listeners.observers)
    // Form feedback may bind before the observer reports visibility. A
    // floating figure is ready to drag only after its handle is listening.
    const inline = options.mode === 'inline'
    return wait(
      'ready ' + JSON.stringify(options),
      (s) =>
        s.figure &&
        s.listeners.scope > 1 &&
        (inline ? s.listeners.button === 0 : s.listeners.button > 0) &&
        s.action === 'idle' &&
        !s.settling,
    )
  }
  const reset = async (options = {}) => {
    await render({ off: true })
    return render(options)
  }
  const move = ({ x, y }) => page.mouse.move(x, y)
  async function press(fraction = 0.28, y) {
    const point = midpoint((await sample()).figure, fraction, y)
    await move(point)
    await page.mouse.down()
    return point
  }
  async function grab(fraction = 0.28, point = { x: 401, y: 301 }) {
    await press(fraction)
    await move(point)
    return wait('captured drag', (s) => s.action === 'drag' && s.captured.length > 0)
  }
  const release = async () => {
    await page.mouse.up()
    return wait('return to dock', neutral)
  }
  return { sample, wait, render, reset, press, move, grab, release }
}

async function touchCases(page, { reset, wait, sample, move, release }) {
  const session = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    const initial = await reset()
    await touch('touchStart', { ...midpoint(initial.figure, 0.28), id: 1 })
    const primary = { x: 401, y: 301, id: 1 }
    await touch('touchMove', primary)
    await wait('touch drag', (s) => s.grip === 'lift' && s.captured.length === 1)
    const pressed = await wait('touch contact', (s) => Math.abs(midpoint(s.center).x - primary.x) <= 1)
    const secondary = { ...midpoint(pressed.figure, 0.76), id: 2 }
    await touch('touchStart', primary, secondary)
    await touch('touchMove', primary, { x: 610, y: 140, id: 2 })
    const moved = await sample()
    assert.ok(moved.events.extra > initial.events.extra)
    assert.equal(moved.grip, 'lift')
    assert.ok(Math.abs(midpoint(moved.center).x - primary.x) <= 1)
    await touch('touchCancel')
    const cancelled = await wait('pointercancel', neutral)
    assert.ok(cancelled.events.cancelled > initial.events.cancelled)
    assert.ok(cancelled.events.capture > initial.events.capture)
    assert.deepEqual(cancelled.box, initial.box)

    // Mouse and touch are both primary. A second device cannot reset
    // the touch owner's click suppression or strand the captured pose.
    await touch('touchStart', { ...midpoint(cancelled.figure, 0.28), id: 3 })
    await touch('touchMove', { ...primary, id: 3 })
    const held = await wait(
      'touch regrab',
      (s) => s.grip === 'lift' && Math.abs(midpoint(s.center).x - primary.x) <= 1,
    )
    await move(midpoint(held.figure))
    await page.mouse.down()
    assert.deepEqual((await sample()).events.primary.slice(-2), ['touch', 'mouse'])
    await touch('touchEnd')
    const done = await release()
    assert.equal(done.reaction, undefined)
    assert.equal(done.events.bubble, cancelled.events.bubble)
    assert.ok(done.box.x < 24)
    console.log('PASS touch cancellation, second finger ignored, mixed primary input released')
  } finally {
    await session.detach()
  }
}

async function armorCases(page, { reset }) {
  const armor = page.getByRole('button', { name: /Suit up|Remove armor/ })
  const checkPixel = (red) =>
    page.waitForFunction((expected) => {
      const canvas = document.querySelector('canvas.au-companion-pixels')
      return canvas?.width === 1 && canvas.getContext('2d').getImageData(0, 0, 1, 1).data[0] === expected
    }, red)
  for (const [sample, variant] of [
    [undefined, undefined],
    ['plain', undefined],
    ['plain', 'chibi'],
    ['classic-only', 'chibi'],
  ]) {
    const result = await reset({ sample, variant, mecha: true })
    assert.equal(result.variant, variant ?? 'classic')
    assert.equal(result.mecha, 'false')
    assert.equal(await armor.count(), 0)
    if (sample) await checkPixel(variant === 'chibi' ? 11 : 23)
  }
  for (const [sample, variant, normal, suit] of [
    ['classic-only', 'classic', 23, 89],
    ['static', 'chibi', 11, 63],
  ]) {
    await reset({ sample, variant })
    await checkPixel(normal)
    await page.getByRole('button', { name: 'Suit up' }).click()
    await checkPixel(suit)
    await page.getByRole('button', { name: 'Remove armor' }).click()
    await checkPixel(normal)
  }
  console.log('PASS only matching custom portraits offer armor, paint it and switch back')
}

async function pixelCases(page, { reset, wait, grab, release }) {
  // The optional clips follow the selected proportion, never another
  // proportion's fallback. Missing forced actions keep plain movement.
  for (const [sampleName, extra, side, pose, clip] of [
    ['static', {}, 0.28, undefined, undefined],
    ['legacy', {}, 0.74, undefined, 'idle'],
    ['both', { motion: undefined }, 0.28, undefined, undefined],
    ['split', { variant: 'chibi' }, 0.74, 'lift', 'lift'],
    ['split', { variant: 'classic' }, 0.28, 'tug', 'tug'],
    ['split', { variant: 'chibi', dragEffect: 'tug' }, 0.28, undefined, 'idle'],
    ['both', { dragEffect: 'none' }, 0.28, undefined, 'idle'],
    ['both', { mecha: true }, 0.28, undefined, 'guard'],
    ['both', {}, 0.74, 'tug', 'tug'],
    ['both', { dragEffect: 'lift' }, 0.74, 'lift', 'lift'],
    ['both', { dragEffect: 'tug' }, 0.28, 'tug', 'tug'],
  ]) {
    const label = JSON.stringify([sampleName, extra, side])
    await reset({ sample: sampleName, motion: true, ...extra })
    // Interaction readiness can precede the first indexed paint. Establish
    // the expected resting pose before comparing it with the released pose.
    const restingClip = clip && (extra.mecha ? 'guard' : 'idle')
    const start = await wait(
      'initial pose ' + label,
      (s) => neutral(s) && s.clip === restingClip && s.timers === (restingClip ? 1 : 0),
    )
    if (sampleName === 'both') {
      assert.doesNotMatch(start.description, /corner|peek/i)
      assert.match(start.description, /Arrow keys.*Escape/)
    }
    await page.evaluate(() => window.resetColors())
    const held = await grab(side)
    assert.equal(held.grip, pose, label)
    const result = await wait(label, (s) => s.clip === clip && !s.listeners.scope)
    if (pose) {
      const red = pose === 'lift' ? 40 : 60
      const both = await wait('both indexed cells ' + label, (s) =>
        [red, red + 1].every((k) => s.colors.includes(k)),
      )
      assert.equal(both.commits, result.commits, label)
      assert.equal(both.timers, 1, label)
      assert.ok(Math.abs(midpoint(both.center, 0.5, 0.5).x - 401) <= 1, label)
      assert.ok(Math.abs(midpoint(both.center, 0.5, 0.5).y - 301) <= 1, label)
      await page.keyboard.press('Escape')
    } else {
      assert.equal(result.center.width, 0, label)
      assert.equal(result.timers, clip ? 1 : 0, label)
    }
    const end = await release()
    assert.equal(end.clip, start.clip, label)
    assert.equal(end.reaction, undefined, label)
    assert.equal(end.events.bubble, start.events.bubble, label)
    if (!pose) assert.ok(end.box.x < 24, label)
  }
  console.log('PASS static, legacy, unapproved, armor, absent, individual and forced indexed actions')
}

async function threshold(page, { reset, press, sample, move, release, wait, render }) {
  const start = await reset({ dragEffect: 'none' })
  await page.focus('#draft')
  await move(midpoint(start.figure))
  await page.mouse.down({ button: 'right' })
  await move({ x: 477, y: 223 })
  await page.mouse.up({ button: 'right' })
  const right = await sample()
  assert.equal(right.events.capture, start.events.capture)
  assert.deepEqual(right.box, start.box)
  const a = await press()
  await move({ x: a.x + 3, y: a.y + 3 })
  const under = await sample()
  assert.deepEqual(under.box, start.box)
  assert.equal(under.action, 'idle')
  assert.ok(under.captured.length)
  await page.mouse.up()
  await wait('tap within movement allowance', (s) => s.reaction === 'hello')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'draft')

  const b = await press()
  await move({ x: b.x + 3, y: b.y + 4 })
  const threshold = await wait('exactly 5px starts drag', (s) => s.action === 'drag' && !s.timers)
  const docked = await release()
  assert.equal(
    docked.events.clicks,
    threshold.events.clicks + 1,
    'Browser produced a compatibility click',
  )
  assert.equal(docked.events.bubble, threshold.events.bubble, 'Drop cannot trigger a parent action')
  await page.focus('.au-companion-figure')
  await page.keyboard.press('ArrowLeft')
  const left = await sample()
  assert.ok(left.box.x < 24)
  await page.keyboard.press('Control+ArrowRight')
  assert.deepEqual((await sample()).box, left.box)
  await page.keyboard.press('ArrowUp')
  assert.ok(Math.abs((await sample()).box.y - left.box.y + 40) < 1)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  assert.deepEqual((await sample()).box, docked.box)
  await page.keyboard.press('Enter')
  await wait('keyboard activation after drag', (s) => s.reaction === 'hello')

  // Transition to inline mode while pressed. An old compatibility click
  // does not count as a new pointerdown, but the next real click must work.
  await reset({ sample: 'both', motion: true })
  await press()
  await move({ x: 400, y: 300 })
  await wait('drag before inline', (s) => s.grip === 'lift')
  const inline = await render({ mode: 'inline', sample: 'both', motion: true })
  assert.equal(inline.description, null)
  await move(midpoint(inline.figure))
  await page.mouse.up()
  const suppressed = await wait('release over inline version', neutral)
  assert.equal(suppressed.events.bubble, inline.events.bubble)
  assert.equal(suppressed.events.clicks, inline.events.clicks + 1)
  await press()
  await page.mouse.up()
  await wait('new inline click', (s) => s.reaction === 'hello')
  for (const interruption of ['Escape', 'replacement']) {
    const initial = await reset(activeSkin)
    await press()
    if (interruption === 'Escape') await page.keyboard.press('Escape')
    else await render({ ...activeSkin, sample: 'split' })
    await page.mouse.up()
    const cancelled = await wait(interruption + ' while pressed', neutral)
    assert.equal(
      cancelled.events.bubble,
      initial.events.bubble,
      interruption + ' before 5px must suppress the release click',
    )
    assert.equal(cancelled.events.clicks, initial.events.clicks + 1)
    await press()
    await page.mouse.up()
    await wait('fresh click after ' + interruption, (s) => s.reaction === 'hello')
  }
  console.log('PASS movement threshold, cancellation, keyboard, click suppression and fresh inline click')
}

const activeSkin = { sample: 'all', motion: true }
function clean(state) {
  assert.equal(state.frames, 0)
  assert.equal(state.timers, 0)
  assert.equal(state.orphaned, 0)
  assert.equal(state.retained, 0)
  assert.deepEqual(state.captured, [])
  for (const [key, count] of Object.entries(state.listeners)) assert.equal(count, 0, key)
}
async function interrupt(page, { sample, reset, render, wait, grab, release, move }) {
  for (const reason of [
    'capture loss',
    'blur',
    'resize',
    'skin',
    'variant',
    'motion preference',
    'collapse',
    'unmount',
  ]) {
    const initial = await reset(activeSkin)
    await grab()
    const held = await wait('animated lift', (s) => s.clip === 'lift' && s.listeners.scope === 0)
    assert.equal(held.captured.length, 1, reason)
    assert.ok(held.listeners.gesture > 0, reason)
    if (reason === 'capture loss') {
      await page.evaluate(() =>
        document.querySelector('.au-companion-figure').releasePointerCapture(window.mouseId),
      )
      await move({ x: 404, y: 305 })
    }
    if (reason === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    if (reason === 'resize') await page.setViewportSize({ width: 390, height: 640 })
    if (reason === 'skin') await render({ ...activeSkin, sample: 'split' })
    if (reason === 'variant') await render({ ...activeSkin, variant: 'chibi' })
    if (reason === 'motion preference') await page.emulateMedia({ reducedMotion: 'reduce' })
    if (reason === 'collapse')
      await page.evaluate(() => document.querySelector('.au-companion-minimize').click())
    if (reason === 'unmount') await render({ off: true })
    const state = await wait(
      'interruption: ' + reason,
      (s) =>
        !s.listeners.gesture &&
        !s.frames &&
        !s.transforms &&
        !s.captured.length &&
        !s.grip &&
        !s.settling &&
        s.action !== 'drag',
    )
    await page.mouse.up()
    if (reason === 'unmount') {
      clean(state)
      continue
    }
    if (reason === 'collapse') {
      assert.equal(state.collapsed, 'true')
      assert.equal(state.figure, null)
      assert.equal(state.listeners.button, 0)
      assert.equal(state.listeners.scope, 0)
      assert.equal(state.timers, 0)
      continue
    }
    const restored = await wait(
      'feedback restored: ' + reason,
      (s) => neutral(s) && s.listeners.scope === initial.listeners.scope,
    )
    assert.deepEqual(restored.listeners, initial.listeners, reason)
    assert.equal(restored.events.bubble, initial.events.bubble, reason)
    if (reason === 'capture loss') assert.ok(restored.events.loss > initial.events.loss)
    if (reason === 'resize') {
      assert.ok(restored.box.x >= 0 && restored.box.x + restored.box.width <= 390)
      assert.ok(restored.box.y >= 0 && restored.box.y + restored.box.height <= 640)
      await page.setViewportSize(view)
    }
    if (reason === 'motion preference') {
      assert.equal(restored.paused, 'true')
      assert.equal(restored.clip, undefined)
      assert.equal(restored.timers, 0)
      const plain = await grab()
      assert.equal(plain.grip, undefined)
      const dropped = await release()
      assert.ok(dropped.box.x < 24)
      assert.equal(dropped.draws, restored.draws)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await wait('motion resumes', (s) => s.clip === 'idle')
    } else {
      assert.equal((await sample()).clip, 'idle', reason)
    }
  }
  console.log(
    'PASS capture loss, window blur event, resize, skin/variant switches, reduced motion, collapse and unmount',
  )
}

async function corner(page, { reset, wait, press, move, sample, release }) {
  await reset({ dragEffect: 'none' })
  const a = await press(0.5, 0.82)
  await move({ ...a, x: a.x + 23 })
  await release()
  const b = await press(0.5, 0.82)
  await move({ ...b, x: b.x + 24 })
  await page.mouse.up()
  await wait('corner threshold', (s) => s.peek === 'true')
  await page.focus('.au-companion-figure')
  await page.keyboard.press('Escape')
  await wait('keyboard exits peek', neutral)
  assert.equal((await sample()).reaction, undefined)
  console.log('PASS corner threshold independent of pose effects')
}

async function pullFromCorner(page, { reset, wait, press, move, sample, release }) {
  const parked = () =>
    wait('stable corner capture target', (s) => s.peek === 'true' && !s.captured.length)
  const dock = async (left) => {
    await press()
    await move({ x: left ? 20 : view.width - 20, y: view.height - 24 })
    await page.mouse.up()
    const result = await parked()
    assert.equal(result.box.x < view.width / 2, left)
    return result
  }
  // Pull from the visible part of the artwork itself. A return by click
  // or Escape alone does not test whether the next press is draggable.
  for (const source of [undefined, 'legacy', 'all']) {
    for (const variant of ['chibi', 'classic']) {
      await reset({ sample: source, motion: true, variant })
      for (const left of [true, false]) {
        await dock(left)
        const hand = left ? 'lift' : 'tug'
        const expected = source === 'legacy' ? undefined : hand
        await press(left ? 0.28 : 0.71, 0.74)
        const dest = { x: 461, y: 246 }
        await move(dest)
        const held = await wait(
          'pull in one press',
          (s) =>
            s.dragging === 'true' &&
            !s.peek &&
            s.captured.length === 1 &&
            s.grip === expected &&
            (source !== 'all' || s.clip === hand),
        )
        if (expected) {
          const point = midpoint(held.center, 0.5, 0.5)
          assert.ok(Math.hypot(point.x - dest.x, point.y - dest.y) < 1.5)
        }
        assert.equal((await release()).reaction, undefined)
        await dock(left)
        const where = await press(left ? 0.32 : 0.68, 0.84)
        await move({ ...where, y: where.y - 31 })
        const freed = await release()
        assert.equal(freed.peek, undefined, 'short pull must not snap into its starting corner')
        assert.equal(freed.reaction, undefined)
      }
    }
  }
  await reset({ sample: 'all', motion: true })
  await dock(true)
  await press(0.63, 0.74)
  await move({ x: 405, y: 310 })
  await wait('pull before cancel', (s) => s.grip === 'tug')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  const cancelled = await parked()
  assert.equal(cancelled.box.x, 0)
  await press(0.3, 0.73)
  await move({ x: view.width - 20, y: view.height - 27 })
  await page.mouse.up()
  assert.ok((await parked()).box.x > view.width / 2)
  await page.focus('.au-companion-figure')
  await page.keyboard.press('ArrowLeft')
  const keyboard = await wait('arrow pulls from corner', neutral)
  assert.ok(keyboard.box.x < view.width / 2)
  assert.equal(keyboard.reaction, undefined)
  const session = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    await dock(false)
    for (const cancel of [true, false]) {
      const start = midpoint((await sample()).figure, 0.3, 0.75)
      await touch('touchStart', { ...start, id: 1 })
      await touch('touchMove', { x: 433, y: 253, id: 1 })
      await wait('touch lifts from corner', (s) => s.grip === 'lift' && s.captured.length === 1)
      if (cancel) {
        await touch('touchCancel')
        await parked()
      } else {
        await touch('touchEnd')
        const up = await wait('touch returns to ordinary dock', neutral)
        assert.equal(up.reaction, undefined)
      }
    }
  } finally {
    await session.detach()
  }
  console.log(
    'PASS direct corner pull on first press, both sides, short release, reverse, cancel, keyboard and touch',
  )
}
async function stress(page, { sample, press, move, grab, reset, render, release, wait }) {
  const start = await reset(activeSkin)
  await grab()
  const active = await wait('first frame', (s) => s.clip === 'lift' && !s.listeners.scope)
  // Same logical skin on a parent update must not break capture.
  await page.evaluate((options) => window.render(options), activeSkin)
  const before = await sample()
  assert.deepEqual(before.captured, active.captured)
  assert.equal(before.grip, 'lift')
  const pending = await page.evaluate(() => {
    const handle = document.querySelector('.au-companion-figure')
    for (let i = 0; i < 10000; i++) {
      handle.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          pointerId: window.mouseId,
          pointerType: 'mouse',
          isPrimary: true,
          buttons: 1,
          clientX: 400 + (i % 90),
          clientY: 180 + (i % 160),
        }),
      )
    }
    window.storm()
    return window.audit()
  })
  assert.equal(pending.frames, 1)
  assert.equal(pending.peak, 1)
  const held = await wait(
    'pendulum rests while cells continue',
    (s) => s.frames === 0 && s.draws - before.draws >= 4,
  )
  assert.equal(held.timers, 1)
  assert.equal(held.reaction, undefined)
  assert.equal(held.commits, before.commits)
  assert.equal(held.listeners.scope, 0)
  const docked = await release()
  assert.deepEqual(docked.listeners, start.listeners)
  assert.ok(docked.commits - held.commits <= 2)
  assert.ok(
    active.commits > start.commits && active.commits - start.commits <= 2,
    'Profiler observed drag start',
  )
  console.log('PASS 10000 rapid moves + 10000 feedback events during grab', {
    whileHeld: held.commits - before.commits,
    peakPendingFrames: held.peak,
    paints: held.draws - before.draws,
    timers: held.timers,
  })

  // Re-grab a returning figure near its destination. Even a slow browser
  // can hit the same button when it advances a spring frame between calls.
  await reset(activeSkin)
  let count = 0
  for (; count < 12; count++) {
    await grab(0.28, { x: 830, y: 307 })
    await page.mouse.up()
    const returning = await wait('spring started', (s) => s.settling === 'true')
    assert.equal(returning.frames, 1)
    await press(0.7)
    const caught = await sample()
    assert.equal(caught.captured.length, 1)
    assert.equal(caught.settling, undefined)
    assert.equal(caught.frames, 0)
    await move({ x: 840, y: 350 })
    await wait('new grip replaces previous spring', (s) => s.grip === 'tug' && s.clip === 'tug')
    await page.keyboard.press('Escape')
    const idle = await release()
    assert.deepEqual(idle.listeners, start.listeners)
    assert.equal(idle.timers, 1)
    assert.equal(idle.peak, 1)
    assert.equal(idle.reaction, undefined)
  }
  await grab()
  await page.mouse.up()
  await wait('unmount during spring', (s) => s.settling === 'true')
  clean(await render({ off: true }))
  const unmounted = await sample()
  await page.evaluate(() => window.storm())
  await pause(460)
  const final = await sample()
  clean(final)
  assert.equal(final.commits, unmounted.commits)
  assert.equal(final.draws, unmounted.draws)
  console.log(
    'PASS interrupted returns',
    count,
    '· no pending frames, timers, detached paints or tracked handlers',
  )
}

async function edges(page, { reset, wait, move, press, sample, release }) {
  await reset(activeSkin)
  await press()
  for (const [x, y] of [
    [0, 0],
    [view.width - 1, 0],
    [view.width - 1, view.height - 1],
    [0, view.height - 1],
  ]) {
    await move({ x, y })
    const visible = await wait(
      'visible at ' + [x, y],
      (s) =>
        s.grip === 'lift' &&
        Math.abs(x ? s.figure.x + s.figure.width - view.width : s.figure.x) < 1 &&
        Math.abs(y ? s.figure.y + s.figure.height - view.height : s.figure.y) < 1,
    )
    assert.ok(visible.captured.length)
    assert.equal(visible.listeners.scope, 0)
  }
  await page.keyboard.press('Escape')
  await release()
  await page.getByRole('button', { name: 'Rest' }).click()
  const asleep = await wait('sleep without sheet', (s) => s.action === 'sleep' && !s.timers)
  await press()
  await move({ x: 320, y: 170 })
  await wait('passive movement while asleep', (s) => s.box.x < 320 && s.action === 'sleep')
  assert.ok(
    await page
      .locator('.au-companion-controls')
      .evaluate(
        (el) =>
          getComputedStyle(el).visibility === 'hidden' &&
          [...el.querySelectorAll('button')].every(
            (button) => getComputedStyle(button).pointerEvents === 'none',
          ),
      ),
  )
  await page.mouse.up()
  const positioned = await wait(
    'remains asleep',
    (s) => !s.frames && !s.captured.length && !s.transforms && s.action === 'sleep',
  )
  assert.equal(positioned.reaction, undefined)
  assert.equal(positioned.grip, undefined)
  assert.equal(positioned.draws, asleep.draws)
  assert.equal((await sample()).timers, 0)
  console.log('PASS recoverable figure at all edges and quiet reposition while sleeping')
}
await run(async (page) => {
  const data = fixture(page)
  if (process.argv.includes('--routine')) {
    await checkRoutine(page, data)
    clean(await data.render({ off: true }))
    return
  }
  await threshold(page, data)
  await touchCases(page, data)
  await armorCases(page, data)
  await pixelCases(page, data)
  await interrupt(page, data)
  await corner(page, data)
  await pullFromCorner(page, data)
  await edges(page, data)
  await stress(page, data)
  await checkPerformance(page, data)
  await checkCarry(page, data)
  await checkAmbient(page, data)
  await checkRoutine(page, data)
  clean(await data.render({ off: true }))
})
