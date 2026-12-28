import { useEffect, useRef } from 'react'
import { themes, themePacks, type ThemeName } from '@loie-ui/themes'

// Coordinates are CSS pixels, measured from the hot spot. Keep the bitmap bounded even
// on a large monitor. The glow and the longest tail fit inside this radius.
const radius = 164
const tau = 2 * Math.PI
const cream = '#fff9e8'
const ink = '#221c32'
const clamp = (n: number) => Math.max(0, Math.min(1, n))

// Small engraved silhouettes are deliberately simpler than the corresponding seals.
const ornaments = {
  neutral: ['M-3 -3H3V3H-3Z', 96, 0, 1],
  clover: ['M0 -1C-6 -6 6 -6 0 -1C6 -6 6 6 1 0C6 6 -6 6 0 1C-6 6 -6 -6 0 -1Z', 148, 2.2, 4],
  lyre: ['M-4 4Q-3 -4 5 -5L3 -1L0 0L2 1Q0 3 -4 4Z', 181, 4.8, 3],
  amber: ['M0 -5L4 0L0 5L-4 0ZM0 -2L-1.4 0L0 2L1.4 0Z', 116, 0, 4],
  cloudbell: ['M-4 2Q-3 1 -3 -1A3 3 0 1 1 3 -1Q3 1 4 2ZM-1.5 3H1.5Q0 6 -1.5 3Z', 174, 3.5, 2],
  sakura: ['M0 5Q-6 0 -2 -5L0 -3L2 -5Q6 0 0 5Z', 190, 5.5, 5],
  verdant: ['M-4 4Q-6 -3 4 -4Q5 4 -3 4L2 -2Z', 168, -3.4, 3],
  thunder: ['M1 -5H4L1 -1H4L-3 5L-1 1H-4Z', 110, 4, 3],
  tide: ['M0 -5Q7 3 0 5Q-7 3 0 -5ZM-2 0Q-2 3 1 3Z', 189, -5, 2],
} as const
type Point = { x: number; y: number; time: number }
type Brush = CanvasRenderingContext2D
type Paint = string | CanvasGradient

function appearance(el: Element) {
  const owner = el.closest<HTMLElement>('.au-root')!
  const name = owner.dataset.theme as ThemeName
  const theme =
    owner.dataset.auMaterial === 'wave'
      ? 'tide'
      : Object.hasOwn(ornaments, name)
        ? (name as keyof typeof ornaments)
        : 'clover'
  const [mark, life, sway, sparks] = ornaments[theme]
  const palette = (themes[name] ?? themes[theme])[owner.dataset.mode === 'dark' ? 'dark' : 'light']
  const design = themePacks[name]
  const customNib = owner.dataset.auNib ?? design?.nib
  if (customNib) {
    const [life, sway, sparks] = (owner.dataset.auTrail ?? design?.trail.join(',') ?? '160,3,3')
      .split(',')
      .map(Number)
    const css = getComputedStyle(owner)
    return {
      ...palette,
      primary: css.getPropertyValue('--au-primary').trim(),
      accent: css.getPropertyValue('--au-accent').trim(),
      gold: css.getPropertyValue('--au-gold').trim(),
      start: owner.dataset.auLight ?? design?.light.primary ?? palette.primary,
      theme: name,
      mark: new Path2D(customNib),
      life,
      sway,
      sparks,
    }
  }
  return {
    ...palette,
    start: themes[theme].light.primary,
    theme,
    mark: new Path2D(mark),
    life,
    sway,
    sparks,
  }
}
type Style = ReturnType<typeof appearance>

const controls = [
  'a[href]',
  'button',
  'select',
  'summary',
  'label[for]',
  'input',
  '.au-check',
  '[role=link]',
  '[role=button]',
  '[role=menuitem]',
  '[role=tab]',
  '[role=switch]',
  '[role=checkbox]',
  '[role=radio]',
  '[role=option]',
  '[role=treeitem]',
].join(',')

function shape(el: Element, cursor: string, pressed: boolean) {
  if (el.closest('[aria-busy=true],.au-spin,.au-loading-veil,.au-skeleton')) return 'wait'
  if (el.closest(':disabled,[aria-disabled=true],.au-check:has(:disabled)')) return 'not-allowed'
  const request = el.closest('[data-au-cursor]')?.getAttribute('data-au-cursor')
  const kind = request || cursor.split(',').at(-1)?.trim()
  if (kind === 'grab' || (!request && el.closest('[draggable=true],input[type=range],[role=slider]')))
    return pressed ? 'grabbing' : 'grab'
  if (kind === 'no-drop') return 'not-allowed'
  if (kind === 'col-resize' || kind === 'e-resize' || kind === 'w-resize') return 'ew-resize'
  if (kind === 'row-resize' || kind === 'n-resize' || kind === 's-resize') return 'ns-resize'
  if (kind === 'nw-resize' || kind === 'se-resize') return 'nwse-resize'
  if (kind === 'ne-resize' || kind === 'sw-resize') return 'nesw-resize'
  if (kind === 'all-scroll') return 'move'
  if (!request && el.closest('[data-cursor=quill]') && el.closest('a[href],button,summary'))
    return 'quill'
  if (kind && kind !== 'auto' && kind !== 'default') return kind
  if (request === 'default') return 'default'
  if (
    el.closest(
      'textarea,[contenteditable]:not([contenteditable=false]),[role=textbox],input:not([type]),input:is([type=text],[type=search],[type=password],[type=email],[type=url],[type=tel],[type=number])',
    )
  )
    return 'text'
  if (el.closest(controls)) return 'pointer'
  if (el.closest('.au-type,pre,code')) return 'text'
  return 'default'
}

// A light rim backed by a dark keyline remains visible over both paper and ink.
function enamel(c: Brush, path: Path2D, color: Paint, width = 1.4) {
  c.strokeStyle = ink
  c.lineWidth = width + 2.2
  c.stroke(path)
  c.strokeStyle = cream
  c.lineWidth = width
  c.stroke(path)
  c.fillStyle = color
  c.fill(path)
}

function seal(c: Brush, style: Style, x: number, y: number, scale: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.fillStyle = color
  c.fill(style.mark, 'evenodd')
  c.restore()
}

function symbol(c: Brush, s: Style, kind: string, time: number) {
  const fill = c.createLinearGradient(-4, 2, 8, 22)
  fill.addColorStop(0, s.accent)
  fill.addColorStop(1, s.start)
  const body = (path: string) => enamel(c, new Path2D(path), fill)
  function line(path: string, color: string, width = 1.5) {
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke(new Path2D(path))
  }
  function disc(x: number, y: number, r: number, color: Paint = fill) {
    const circle = new Path2D()
    circle.arc(x, y, r, 0, tau)
    enamel(c, circle, color)
  }
  switch (kind) {
    case 'pointer':
      body(
        'M-2 13V2Q0 -2 2 2V9Q4 6 6 9Q8 7 10 10Q14 9 14 13V16Q14 19 11 22V24H0L-7 15Q-9 10 -5 11L-2 14Z',
      )
      line('M0 3V9M2 21H10', cream)
      seal(c, s, 6, 15.5, 0.9, cream)
      break
    case 'grab':
    case 'grabbing':
      body(
        kind === 'grab'
          ? 'M-7 0L-9 -7Q-9 -11 -5 -9L-3 -4L-4 -11Q-2 -14 0 -11L1 -4L2 -10Q4 -12 6 -9L5 -3L8 -7Q12 -8 11 -4L9 5L6 10H-5L-12 1Q-12 -3 -9 -2Z'
          : 'M-8 0V-4Q-6 -8 -3 -5Q-1 -9 2 -6Q5 -8 7 -4Q10 -5 10 -1V4L6 9H-5L-11 2Q-12 -2 -8 0L-4 2Z',
      )
      seal(c, s, 1, 2.5, 1, cream)
      break
    case 'text':
    case 'vertical-text':
      if (kind === 'vertical-text') c.rotate(tau / 4)
      body('M-4 -10Q0 -10 0 -8Q0 -10 4 -10H2L1 -8V8L4 10Q0 10 0 8Q0 10 -4 10L-1 8V-8Z')
      line('M-3 0H3', s.accent)
      break
    case 'zoom-in':
    case 'zoom-out':
      body('M4 6L6 4L15 13L13 15Z')
      disc(0, 0, 8)
      line(kind === 'zoom-in' ? 'M-4 0H4M0 -4V4' : 'M-4 0H4', cream, 2)
      break
    case 'not-allowed':
      disc(0, 0, 10, '#b52534')
      line('M-5 -5L5 5', cream, 2.5)
      break
    case 'cell':
    case 'crosshair':
      body('M-1 -11H1V-1H11V1H1V11H-1V1H-11V-1H-1Z')
      if (kind === 'cell') disc(0, 0, 4)
      break
    case 'ew-resize':
    case 'ns-resize':
    case 'nwse-resize':
    case 'nesw-resize':
    case 'move':
      if (kind === 'ns-resize') c.rotate(tau / 4)
      if (kind === 'nwse-resize') c.rotate(tau / 8)
      if (kind === 'nesw-resize') c.rotate(-tau / 8)
      if (kind === 'move') body('M0 -13L4 -8H1V8H4L0 13L-4 8H-1V-8H-4Z')
      body('M-12 0L-6 -5V-1H6V-5L12 0L6 5V1H-6V5Z')
      break
    case 'quill':
      body('M0 0Q2 -17 20 -22L18 -13L12 -10L17 -10Q14 -4 4 -4Z')
      line('M0 0L14 -16', cream)
      break
    default:
      if (kind !== 'wait') {
        body('M0 0L20 13L11 14L16 23L12 25L7 16L2 22Z')
        line('M2.4 4.4L3.7 17M10 14L14 22', '#ffe096', 1)
        seal(c, s, 7.7, 10.8, 0.86, cream)
      }
      if (kind === 'progress' || kind === 'wait') {
        if (kind === 'progress') c.translate(17, 18)
        disc(0, 0, 10)
        seal(c, s, 0, 0, 1, cream)
        c.rotate(time / 150)
        line('M-7 0A7 7 0 1 1 0 7', cream, 2)
      } else if (['help', 'copy', 'alias', 'context-menu'].includes(kind)) {
        disc(17, 18, 7)
        line(
          kind === 'help'
            ? 'M14 16Q14 13 17 13C21 13 21 17 17 18V19M17 22V21.8'
            : kind === 'copy'
              ? 'M13 18H21M17 14V22'
              : kind === 'alias'
                ? 'M13 21L20 14M14 14H20V20'
                : 'M14 16H20M14 18H20M14 20H20',
          cream,
        )
      }
  }
}

// Walk backwards along actual pointer samples. Limit both distance and age so
// teleporting, reversing and stopping cannot leave a line across the viewport.
function ribbon(c: Brush, s: Style, samples: Point[], time: number, fold: number) {
  const head = samples[0]
  let distance = 0
  const length = 42 + 104 * fold
  const path = [{ x: 0, y: 0, width: 1 }]
  for (let i = 1; i < samples.length; i++) {
    const p = samples[i]
    const prev = samples[i - 1]
    const dx = p.x - prev.x
    const dy = p.y - prev.y
    const step = Math.hypot(dx, dy)
    if (!step) continue
    const travel = Math.min(step, length - distance)
    distance += travel
    const age = Math.max(distance / length, clamp((time - p.time) / s.life))
    const wave = s.theme === 'thunder' ? (i % 2 ? -1 : 1) : Math.sin(age * tau)
    const bend = wave * s.sway * Math.sin(age * Math.PI)
    path.push({
      x: prev.x - head.x + (dx * travel - dy * bend) / step,
      y: prev.y - head.y + (dy * travel + dx * bend) / step,
      width: 1 - age,
    })
    if (age >= 1) break
  }
  if (path.length < 2) return
  const tail = path[path.length - 1]
  const light = c.createLinearGradient(0, 0, tail.x, tail.y)
  light.addColorStop(0, cream)
  light.addColorStop(0.3, s.accent)
  light.addColorStop(0.82, s.gold)
  light.addColorStop(1, 'transparent')
  // Two tapered edges, joined by a luminous core.
  function stroke(width: number, color: Paint, opacity: number) {
    c.globalAlpha = opacity * fold
    c.fillStyle = color
    c.beginPath()
    for (const side of [1, -1]) {
      for (let i = 0; i < path.length; i++) {
        const j = side > 0 ? i : path.length - i - 1
        const p = path[j]
        const a = path[Math.max(0, j - 1)]
        const b = path[Math.min(path.length - 1, j + 1)]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const n = (side * width * p.width) / Math.max(1, Math.hypot(dx, dy))
        c.lineTo(p.x - dy * n, p.y + dx * n)
      }
    }
    c.closePath()
    c.fill()
  }
  stroke(10, s.accent, 0.13)
  stroke(7, s.accent, 0.23)
  stroke(5, light, 0.96)
  stroke(1.4, cream, 0.92)
  c.globalAlpha = fold
  if (path.length > 3 && distance > 58) {
    const echo = path[Math.floor(path.length * 0.6)]
    seal(c, s, echo.x, echo.y, 0.86, s.gold)
  }
  const halo = c.createRadialGradient(0, 0, 4, 0, 0, 14)
  halo.addColorStop(0, s.accent)
  halo.addColorStop(1, 'transparent')
  c.fillStyle = halo
  c.fillRect(-14, -14, 28, 28)
  c.fillStyle = cream
  c.beginPath()
  c.arc(0, 0, 5.2, 0, tau)
  c.fill()
  seal(c, s, 0, 0, 1, s.start)
  c.globalAlpha = 1
}

function burst(c: Brush, s: Style, age: number) {
  c.save()
  c.globalAlpha = 1 - age
  c.strokeStyle = s.accent
  c.lineWidth = 1.6
  c.beginPath()
  const r = 6 + 13 * (1 - (1 - age) ** 3)
  c.arc(0, 0, r, 0, tau)
  c.stroke()
  for (let i = 0; i < s.sparks; i++) {
    c.rotate(tau / s.sparks + (i === 0 ? age * s.sway * 0.25 : 0))
    seal(c, s, 0, r + age * 12, 0.76, i % 2 ? s.gold : s.accent)
  }
  c.restore()
}

const fine = '(any-pointer: fine) and (any-hover: hover)'
const reduced = '(prefers-reduced-motion: reduce)'
const forced = '(forced-colors: active)'

function attach(canvas: HTMLCanvasElement, root: HTMLElement, win: Window) {
  const doc = root.ownerDocument
  const mouse = win.matchMedia(fine)
  const quiet = win.matchMedia(reduced)
  const contrast = win.matchMedia(forced)
  const ctx =
    typeof Path2D !== 'undefined' && typeof canvas.showPopover === 'function'
      ? canvas.getContext('2d')
      : null
  if (!ctx) {
    root.dataset.auCursorFallback = ''
    return () => root.removeAttribute('data-au-cursor-fallback')
  }
  canvas.popover = 'manual'
  root.dataset.auFluidScope = ''
  const samples: Point[] = []
  let target: Element | null = null
  let underneath: Element | null = null
  let pointerId = 0
  let style: Style
  let kind = 'default'
  let frame = 0
  let pressed = false
  let recheck = false
  let speed = 0
  let click: Point | undefined

  function schedule() {
    if (!frame) frame = win.requestAnimationFrame(paint)
  }

  function hide() {
    target?.removeAttribute('data-au-cursor-active')
    underneath?.removeAttribute('data-au-cursor-active')
    underneath = null
    target = null
    pressed = false
    if (frame) win.cancelAnimationFrame(frame)
    speed = 0
    frame = 0
    samples.length = 0
    click = undefined
    recheck = false
    if (canvas.matches(':popover-open')) canvas.hidePopover()
  }

  function show() {
    if (canvas.matches(':popover-open')) return true
    if (!canvas.isConnected) return false
    try {
      canvas.showPopover()
      return canvas.matches(':popover-open')
    } catch {
      // A detached document or cancelled beforetoggle cannot host an overlay.
      return false
    }
  }

  function hit(next: Element | null) {
    if (!next || next.closest('[data-au-fluid-scope]') !== root || next.matches('iframe,embed,object')) {
      hide()
      return false
    }
    if (target === next && !recheck) return true
    // Read the author's cursor before hiding only the element under the mouse.
    target?.removeAttribute('data-au-cursor-active')
    underneath?.removeAttribute('data-au-cursor-active')
    underneath = null
    target = next
    const css = win.getComputedStyle(next).cursor
    style = appearance(next)
    canvas.dataset.theme = style.theme
    recheck = false
    kind = shape(next, css, pressed)
    return true
  }

  function paint() {
    frame = 0
    const head = samples[0]
    if (!head) return
    // With capture, the element receiving events can differ from the one
    // supplying the CSS cursor. Keep the drag glyph and cover both within scope.
    const captured = pressed && target?.hasPointerCapture(pointerId)
    const actual = captured || recheck ? doc.elementFromPoint(head.x, head.y) : null
    if (recheck && !hit(captured ? target : actual)) return
    if (captured && actual?.closest('[data-au-fluid-scope]') !== root) return hide()
    const cover = captured && actual !== target ? actual : null
    if (cover !== underneath) {
      underneath?.removeAttribute('data-au-cursor-active')
      underneath = cover
    }
    if (!target?.isConnected || !show()) return hide()
    const now = win.performance.now()
    const size = Math.round(2 * radius * Math.min(4, win.devicePixelRatio || 1))
    if (canvas.width !== size) canvas.width = canvas.height = size
    const scale = size / (2 * radius)
    const c = ctx!
    c.setTransform(scale, 0, 0, scale, size / 2, size / 2)
    c.clearRect(-radius, -radius, 2 * radius, 2 * radius)
    c.lineJoin = c.lineCap = 'round'
    const velocity = speed * Math.exp(-Math.max(0, now - head.time - 18) / 42)
    const progress = quiet.matches || pressed ? 0 : clamp((velocity - 0.24) / 1.44)
    const fold = progress * progress * (3 - 2 * progress)
    if (fold > 0) ribbon(c, style, samples, now, fold)
    if (click) {
      const age = (now - click.time) / (style.life + 112)
      if (age >= 1 || quiet.matches) click = undefined
      else {
        c.save()
        c.translate(click.x - head.x, click.y - head.y)
        burst(c, style, age)
        c.restore()
      }
    }
    c.save()
    const shrink = (1 - fold * 0.84) * (pressed && !quiet.matches ? 0.9 : 1)
    c.scale(shrink, shrink)
    c.globalAlpha = 1 - fold
    symbol(c, style, kind, quiet.matches ? 0 : now)
    c.restore()
    canvas.style.transform = 'translate3d(' + (head.x - radius) + 'px,' + (head.y - radius) + 'px,0)'
    if (canvas.dataset.kind !== kind) canvas.dataset.kind = kind
    canvas.toggleAttribute('data-comet', fold > 0)
    canvas.toggleAttribute('data-pressed', pressed)
    target.toggleAttribute('data-au-cursor-active', true)
    underneath?.toggleAttribute('data-au-cursor-active', true)
    if (fold > 0 || click || (!quiet.matches && (kind === 'wait' || kind === 'progress'))) schedule()
  }

  function point(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || !mouse.matches || contrast.matches || doc.hidden) return hide()
    const el = e.target as Element
    if (pressed !== !!e.buttons) recheck = true
    pressed = !!e.buttons
    const { clientX: x, clientY: y } = e
    pointerId = e.pointerId
    if (!hit(el)) return
    const time = win.performance.now()
    const last = samples[0]
    if (last && time - last.time > 105) {
      speed = 0
      samples.length = 0
    }
    if (!samples.length || x !== last.x || y !== last.y) {
      if (samples.length && !quiet.matches) {
        const dt = Math.max(5, time - last.time)
        const instant = Math.hypot(x - last.x, y - last.y) / dt
        speed = Math.min(3.6, speed * 0.32 + instant * 0.68)
      }
      samples.unshift({ x, y, time })
      if (samples.length > 24) samples.pop()
    }
    if (e.type === 'pointerdown' && kind !== 'not-allowed' && !quiet.matches) click = { x, y, time }
    if (e.type === 'pointerup') speed = 0
    schedule()
  }

  function leave(e: PointerEvent) {
    if (!e.relatedTarget || !root.contains(e.relatedTarget as Node)) hide()
  }

  function refresh() {
    if (!target) return
    recheck = true
    schedule()
  }

  function layer(e: Event) {
    if (e.target === canvas || !target) return
    if (canvas.matches(':popover-open')) canvas.hidePopover()
    refresh()
  }

  const observer = new MutationObserver((records) => {
    if (!target) return
    if (!target.isConnected || records.some((r) => r.target !== canvas && r.target.contains(target)))
      refresh()
  })
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributeFilter: [
      'aria-busy',
      'aria-disabled',
      'disabled',
      'data-theme',
      'data-mode',
      'data-cursor',
      'data-au-cursor',
      'class',
    ],
  })
  const controller = new AbortController()
  const options = { capture: true, passive: true, signal: controller.signal }
  for (const type of ['pointerover', 'pointermove', 'pointerdown', 'pointerup'] as const)
    root.addEventListener(type, point, options)
  root.addEventListener('pointerout', leave, options)
  root.addEventListener('pointercancel', hide, options)
  root.addEventListener('lostpointercapture', refresh, options)
  root.addEventListener('toggle', layer, options)
  root.addEventListener('close', layer, options)
  doc.addEventListener('scroll', refresh, options)
  doc.addEventListener('visibilitychange', hide, options)
  win.addEventListener('resize', refresh, options)
  win.addEventListener('blur', hide, { signal: controller.signal })
  win.addEventListener('pagehide', hide, options)
  win.visualViewport?.addEventListener('resize', refresh, options)
  for (const query of [mouse, contrast]) query.addEventListener('change', hide, options)
  quiet.addEventListener('change', refresh, options)
  return () => {
    controller.abort()
    observer.disconnect()
    hide()
    root.removeAttribute('data-au-fluid-scope')
  }
}

/** Mount once inside a ThemeProvider. A nested theme supplies its own ink and seal. */
export function FluidCursor() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const root = canvas?.closest<HTMLElement>('.au-root')
    const win = root?.ownerDocument.defaultView
    if (!canvas || !root || !win?.matchMedia || win.getComputedStyle(canvas).position !== 'fixed') return
    return attach(canvas, root, win)
  }, [])
  return <canvas width={0} height={0} ref={ref} className="au-fluid-cursor" aria-hidden="true" />
}
