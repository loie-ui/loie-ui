import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { stillAnchor } from './still-anchor'

const useDOMEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const dragThreshold = 5

export type CompanionGrip = 'lift' | 'tug'
export type CompanionDragEffect = 'auto' | CompanionGrip | 'none'
type DragPose = CompanionGrip | 'move'
type Options = {
  enabled: boolean
  variant: 'chibi' | 'classic'
  effect: CompanionDragEffect
  lift: boolean
  tug: boolean
  identity: string
  onDrop?: (corner: boolean) => void
}

type Point = { x: number; y: number }
type Gesture = {
  id: number
  fromPeek: boolean
  start: Point
  pointer: Point
  panel: DOMRect
  target: DOMRect
  pivot: Point
  pose: DragPose
  last: number
  vx: number
  vy: number
  angle: number
  angularSpeed: number
  width: number
  height: number
}

export function choosePose(
  effect: CompanionDragEffect,
  lift: boolean,
  tug: boolean,
  fraction: number,
): DragPose {
  if (effect === 'none' || (!lift && !tug)) return 'move'
  if (effect === 'lift' || effect === 'tug') return (effect === 'lift' ? lift : tug) ? effect : 'move'
  if (!lift) return 'tug'
  if (!tug) return 'lift'
  return fraction <= 0.5 ? 'lift' : 'tug'
}

// The engine fixes grip fractions, never the downloaded file. Match the
// bottom-centred object-fit: contain rectangle, including non-portrait cells.
export function carryAnchor(
  pose: CompanionGrip,
  small: boolean,
  width: number,
  height: number,
  frameWidth = 240,
  frameHeight = 320,
): Point {
  const scale = Math.min(width / frameWidth, height / frameHeight)
  const w = frameWidth * scale,
    h = frameHeight * scale
  const [x, y] = pose === 'lift' ? [60, 42] : small ? [64, 128] : [82, 96]
  return { x: (width - w) / 2 + (w * x) / 240, y: height - h + (h * y) / 320 }
}

function clamp(n: number, low: number, high: number) {
  return Math.max(low, Math.min(n, Math.max(low, high)))
}
function translation(x: number, y: number) {
  return 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)'
}
function nearCorner(g: Gesture) {
  const {
    width,
    height,
    pointer: { x, y },
    start,
  } = g
  // A short pull can end inside the same drop zone. Give it priority
  // over re-docking, while allowing a drag to the opposite corner.
  const startedLeft = start.x < width / 2
  const endsLeft = x < width / 2
  if (g.fromPeek && startedLeft === endsLeft) return false
  return (
    x >= 0 &&
    x <= width &&
    y >= 0 &&
    y <= height &&
    Math.hypot(x - start.x, y - start.y) >= 24 &&
    Math.min(x, width - x) <= Math.min(112, width / 4) &&
    height - y <= Math.min(128, height / 4)
  )
}
function chooseSide(panel: HTMLElement, left: boolean) {
  panel.style.setProperty('--au-pet-x', left ? '0px' : '100vw')
}

/** Gesture coordinates are kept local to the instance. Only entering and
 * leaving a drag update React. The pointer, joint and return spring share
 * one scheduled frame, cancelled on capture loss, hiding or replacement. */
export function useCompanionDrag(
  root: RefObject<HTMLElement | null>,
  figure: RefObject<HTMLButtonElement | null>,
  { enabled, variant, effect, lift, tug, identity, onDrop }: Options,
) {
  const [pose, setPose] = useState<DragPose | null>(null)
  const moved = useRef(false)
  const onExpand = useRef<(() => void) | null>(null)
  useDOMEffect(() => {
    if (pose) onExpand.current?.()
  }, [pose])
  useEffect(() => {
    const panel = root.current!,
      handle = figure.current!
    if (!enabled || !panel || !handle) return
    const body = handle.querySelector<HTMLElement>('.au-companion-body')!
    const grip = handle.querySelector<HTMLElement>('.au-companion-grip')!
    const cord = handle.querySelector<HTMLElement>('.au-companion-cord')!
    const doc = panel.ownerDocument
    const viewport = doc.documentElement
    const win = doc.defaultView!
    let active: Gesture | undefined
    let sheetChange: MutationObserver | undefined
    let raf: number | undefined
    let lastTick = 0
    let currentPosition: Point = { x: 0, y: 0 }

    function unschedule() {
      if (raf !== undefined) win.cancelAnimationFrame(raf)
      raf = undefined
      lastTick = 0
    }
    function restore() {
      unschedule()
      panel.style.removeProperty('transform')
      delete panel.dataset.settling
      body.style.removeProperty('transform')
      body.style.removeProperty('transform-origin')
      grip.style.removeProperty('transform')
      cord.style.removeProperty('transform')
    }
    function place(p: Point) {
      currentPosition = p
      panel.style.transform = translation(p.x, p.y)
    }
    function arm() {
      if (raf === undefined) raf = win.requestAnimationFrame(track)
    }
    function track(now: number) {
      raf = undefined
      const g = active
      if (!g || !moved.current) return
      const { pointer, panel: box, target, pivot } = g
      const offX = target.left - box.left,
        offY = target.top - box.top
      const x = pointer.x - pivot.x - offX,
        y = pointer.y - pivot.y - offY
      // Keep the drawing recoverable at all four edges. A fine thread
      // spans the pointer-to-contact gap only when a boundary intervenes.
      const x1 = clamp(x, -offX, g.width - target.width - offX)
      const y1 = clamp(y, -offY, g.height - target.height - offY)
      place({ x: x1, y: y1 })
      if (g.pose === 'move') return
      const dt = lastTick ? clamp((now - lastTick) / 1000, 0.001, 0.035) : 1 / 60
      lastTick = now
      const displacementX = x - x1,
        displacementY = y - y1
      const stretch = Math.hypot(displacementX, displacementY)
      const lineAngle = Math.atan2(displacementY, displacementX)
      cord.style.transform =
        translation(pivot.x, pivot.y) + ' rotate(' + lineAngle + 'rad) scaleX(' + stretch.toFixed(2) + ')'
      const decay = Math.exp(-Math.max(0, now - g.last) / 84)
      const rest = g.pose === 'lift' ? 12 : 8
      const desired = rest + clamp(g.vx * 0.016 * decay, -28, 22)
      // Integrate a damped pendulum with bounded steps, including after a
      // long task. Only the body has inertia, never the captured point.
      const steps = Math.ceil(dt / 0.009),
        h = dt / steps
      for (let i = 0; i < steps; i++) {
        g.angularSpeed += ((desired - g.angle) * 215 - g.angularSpeed * 19) * h
        g.angle = clamp(g.angle + g.angularSpeed * h, -23, 37)
      }
      body.style.transform = 'rotate(' + g.angle.toFixed(2) + 'deg)'
      if (
        Math.abs(g.angularSpeed) > 0.35 ||
        Math.abs(g.angle - rest) > 0.07 ||
        Math.abs(g.vx * decay) > 4
      )
        arm()
    }

    function pivotFor(pose: DragPose, rect: DOMRect, position: Point) {
      if (pose === 'move') return position
      const canvas = body.querySelector<HTMLCanvasElement>('.au-companion-atlas')
      // Idle, peek and even a manually requested "lift" are not the captured
      // pose. The built-in still owns the contact until the matching frame paints.
      if (panel.dataset.loie && (panel.dataset.grip !== pose || canvas?.dataset.clip !== pose))
        return stillAnchor(pose, variant === 'chibi', rect)
      return carryAnchor(
        pose,
        variant === 'chibi',
        rect.width,
        rect.height,
        canvas?.width || undefined,
        canvas?.height || undefined,
      )
    }
    function markContact(g: Gesture) {
      if (g.pose === 'move') return
      body.style.transformOrigin = g.pivot.x + 'px ' + g.pivot.y + 'px'
      grip.style.transform = translation(g.pivot.x, g.pivot.y)
    }
    function syncContact() {
      const g = active
      if (!g || !moved.current || g.pose === 'move') return
      const next = pivotFor(g.pose, g.target, g.pivot)
      if (next.x === g.pivot.x && next.y === g.pivot.y) return
      g.pivot = next
      markContact(g)
      // Decoding may finish after the pointer has stopped moving. Keep its
      // contact stationary on the same paint, without starting a second loop.
      unschedule()
      track(win.performance.now())
    }
    function expand(g: Gesture) {
      onExpand.current = null
      if (active !== g) return
      // The peek has no toolbar and a different height. Read the normal
      // layout once after React restores it, before the browser paints.
      const prior = g.target
      g.panel = panel.getBoundingClientRect()
      g.target = handle.getBoundingClientRect()
      g.pivot = pivotFor(g.pose, g.target, {
        x: (g.pivot.x / prior.width) * g.target.width,
        y: (g.pivot.y / prior.height) * g.target.height,
      })
      markContact(g)
      unschedule()
      track(win.performance.now())
    }
    function begin(e: PointerEvent) {
      if (active || !e.isPrimary || e.button !== 0) return
      const box = panel.getBoundingClientRect(),
        button = handle.getBoundingClientRect()
      if (!button.width || !button.height) return
      try {
        handle.setPointerCapture(e.pointerId)
      } catch {
        return
      }
      const fraction = (e.clientX - button.left) / button.width
      // Custom skins need a known cell size. The built-in companion has a static pose
      // and can always lift, even with a sparse or pending action set.
      const canvas = body.querySelector<HTMLCanvasElement>('.au-companion-atlas')
      const choice =
        !panel.dataset.loie && canvas && (!canvas.dataset.clip || !canvas.width || !canvas.height)
          ? 'move'
          : choosePose(effect, lift, tug, fraction)
      const at = { x: e.clientX, y: e.clientY }
      const pivot = pivotFor(choice, button, { x: at.x - button.left, y: at.y - button.top })
      moved.current = false
      // A new grab can catch an object while it returns to the side.
      const interrupted = panel.dataset.settling
      restore()
      if (interrupted) place({ x: box.left, y: box.top })
      active = {
        id: e.pointerId,
        fromPeek: panel.dataset.peek === 'true',
        start: at,
        pointer: at,
        panel: box,
        target: button,
        pivot,
        pose: choice,
        last: e.timeStamp,
        vx: 0,
        vy: 0,
        angle: 0,
        angularSpeed: 0,
        width: viewport.clientWidth,
        height: viewport.clientHeight,
      }
      doc.addEventListener('keydown', escape, true)
      win.addEventListener('blur', cancel)
      win.addEventListener('resize', cancel)
    }
    function move(e: PointerEvent) {
      const g = active
      if (!g || e.pointerId !== g.id) return
      const x = e.clientX,
        y = e.clientY
      if (!moved.current) {
        if (Math.hypot(x - g.start.x, y - g.start.y) < dragThreshold) return
        moved.current = true
        if (panel.dataset.loie && g.pose !== 'move' && body.querySelector('.au-companion-performance')) {
          // data-clip changes on first paint or fallback, never on each frame.
          sheetChange = new win.MutationObserver(syncContact)
          sheetChange.observe(body, { subtree: true, childList: true, attributeFilter: ['data-clip'] })
        }
        if (g.fromPeek) onExpand.current = () => expand(g)
        else markContact(g)
        setPose(g.pose)
      }
      const elapsed = clamp(e.timeStamp - g.last, 4, 100)
      const alpha = 1 - Math.exp(-elapsed / 36)
      g.vx += (clamp(((x - g.pointer.x) * 1000) / elapsed, -2400, 2400) - g.vx) * alpha
      g.vy += (clamp(((y - g.pointer.y) * 1000) / elapsed, -1600, 1600) - g.vy) * alpha
      g.pointer = { x, y }
      g.last = e.timeStamp
      arm()
    }

    function settle(g: Gesture) {
      const from = currentPosition
      panel.style.removeProperty('transform')
      const dock = panel.getBoundingClientRect()
      const dx = from.x - dock.left,
        dy = from.y - dock.top
      const start = win.performance.now()
      const decay = Math.exp(-Math.max(0, start - g.last) / 84)
      const vx = clamp(g.vx * decay, -550, 550),
        vy = clamp(g.vy * decay, -450, 450)
      panel.dataset.settling = 'true'
      body.style.transformOrigin = '50% 92%'
      // Critically damped travel to the nearest side and a restrained
      // angular follow-through at the feet. Neither changes hit geometry.
      function step(now: number) {
        const s = Math.max(0, (now - start) / 1000)
        if (s >= 0.38 || doc.hidden) {
          restore()
          return
        }
        const fade = Math.exp(-24 * s)
        const x = dock.left + (dx + (vx + 24 * dx) * s) * fade
        const y = dock.top + (dy + (vy + 24 * dy) * s) * fade
        place({ x: clamp(x, 0, g.width - dock.width), y: clamp(y, 0, g.height - dock.height) })
        const angle =
          (g.angle * 0.6 * Math.cos(23 * s) + clamp(vx / 100, -5, 5) * Math.sin(23 * s)) *
          Math.exp(-12 * s)
        body.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)'
        raf = win.requestAnimationFrame(step)
      }
      step(start)
    }
    function releaseCapture() {
      const g = active
      active = undefined
      sheetChange?.disconnect()
      sheetChange = undefined
      onExpand.current = null
      doc.removeEventListener('keydown', escape, true)
      win.removeEventListener('blur', cancel)
      win.removeEventListener('resize', cancel)
      if (g && handle.hasPointerCapture(g.id)) handle.releasePointerCapture(g.id)
    }
    function cancel() {
      if (!active) return
      // The browser can still send a click when a cancelled press ends
      // inside the button, including before the drag threshold.
      moved.current = true
      releaseCapture()
      restore()
      setPose(null)
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || !active) return
      e.preventDefault()
      e.stopPropagation()
      cancel()
    }
    function end(e: PointerEvent) {
      const g = active
      if (!g || g.id !== e.pointerId) return
      if (e.type !== 'pointerup') {
        cancel()
        return
      }
      // A fast release may arrive before a separate move or before the
      // expanded layout has committed. It must still exit the corner.
      const stillCompact = g.fromPeek && panel.dataset.peek === 'true'
      if (stillCompact && Math.hypot(e.clientX - g.start.x, e.clientY - g.start.y) >= dragThreshold) {
        moved.current = true
      }
      unschedule()
      if (moved.current) {
        g.pointer = { x: e.clientX, y: e.clientY }
        track(win.performance.now())
        unschedule()
      }
      releaseCapture()
      restore()
      if (!moved.current) return
      chooseSide(panel, g.pointer.x < g.width / 2)
      panel.style.setProperty('--au-pet-y', currentPosition.y + 'px')
      setPose(null)
      const corner = !!onDrop && nearCorner(g)
      if (corner || g.fromPeek) onDrop?.(corner)
      if (!corner && !stillCompact && g.pose !== 'move') settle(g)
    }
    function reposition(e: KeyboardEvent) {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        active ||
        !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
      )
        return
      const top = panel.getBoundingClientRect().top
      restore()
      if (panel.dataset.peek === 'true') onDrop?.(false)
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') chooseSide(panel, e.key === 'ArrowLeft')
      else panel.style.setProperty('--au-pet-y', top + (e.key === 'ArrowUp' ? -40 : 40) + 'px')
      e.preventDefault()
    }
    handle.addEventListener('pointerdown', begin)
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', end)
    handle.addEventListener('pointercancel', end)
    handle.addEventListener('lostpointercapture', end)
    handle.addEventListener('keydown', reposition)
    return () => {
      handle.removeEventListener('pointerdown', begin)
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', end)
      handle.removeEventListener('pointercancel', end)
      handle.removeEventListener('lostpointercapture', end)
      handle.removeEventListener('keydown', reposition)
      if (active) {
        moved.current = true
        setPose(null)
      }
      releaseCapture()
      restore()
    }
  }, [enabled, variant, effect, lift, tug, root, figure, identity, onDrop])
  return { dragging: pose !== null, grip: pose === 'move' ? undefined : (pose ?? undefined), moved }
}
