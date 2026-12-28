import { reactionMotionNames } from './media'

export const feedbackEvents = reactionMotionNames.filter((name) => name !== 'password')
/** The channel only carries a fixed outcome. There is no message or field payload. */
export type CompanionEvent = 'invalid' | 'disabled' | 'saved' | (typeof feedbackEvents)[number]
const channel = 'au:companion'
const supported = new Set<string>(['invalid', 'disabled', 'saved', ...feedbackEvents])
type Receiver = (event: CompanionEvent) => void
const scopes = new WeakMap<Element, Set<Receiver>>()
let registered = 0
export function registerCompanionScope(scope: HTMLElement, receive: Receiver) {
  const listeners = scopes.get(scope) ?? new Set<Receiver>()
  if (!listeners.has(receive)) registered++
  listeners.add(receive)
  scopes.set(scope, listeners)
  return () => {
    if (listeners.delete(receive)) registered--
    if (!listeners.size && scopes.get(scope) === listeners) scopes.delete(scope)
  }
}

/** Native capture reaches ancestors first. Respect a nested workspace even
 * while its own companion is asleep, without cancelling any DOM events. */
export function ownsCompanionTarget(scope: HTMLElement, target: Element) {
  for (let el: Element | null = target; el; el = el.parentElement) {
    if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') return false
    if (el === scope) return true
    if (scopes.has(el)) return false
  }
  return false
}

/** Notify the companion bound to this exact element. A submit alone never means success. */
export function notifyCompanion(scope: HTMLElement, event: CompanionEvent) {
  if (!supported.has(event)) return
  const Signal = scope.ownerDocument.defaultView?.CustomEvent ?? CustomEvent
  scope.dispatchEvent(new Signal(channel, { detail: event }))
}

// Components send from their in-place anchor, including when the visible
// message uses a portal. Resolve after the commit so sibling order is irrelevant.
const waiting = new WeakMap<HTMLElement, { events: Set<CompanionEvent>; doc: Document }>()
export function notifyCompanionFrom(source: HTMLElement, event: CompanionEvent) {
  if (!source.isConnected || !supported.has(event)) return
  const doc = source.ownerDocument
  const pending = waiting.get(source)
  if (pending && pending.doc === doc) {
    pending.events.add(event)
    return
  }
  const notice = { events: new Set([event]), doc }
  waiting.set(source, notice)
  queueMicrotask(() => {
    if (waiting.get(source) !== notice) return
    waiting.delete(source)
    if (!registered || !source.isConnected || source.ownerDocument !== doc) return
    let nearest: Set<Receiver> | undefined
    for (let el: HTMLElement | null = source; el; el = el.parentElement) {
      if (el.hidden || el.getAttribute('aria-hidden') === 'true') return
      nearest ??= scopes.get(el)
    }
    // Each recipient may support a different subset. Prioritize only after
    // filtering, so an unsupported error cannot swallow a valid saved event.
    if (nearest) for (const deliver of nearest) for (const event of notice.events) deliver(event)
  })
}

export function listenToCompanion(
  scope: HTMLElement,
  react: (event: CompanionEvent) => void,
  onTyping?: () => void,
) {
  const win = scope.ownerDocument.defaultView ?? window
  // A local typing pose observes only the control kind. Never inspect values,
  // keystrokes or clipboard data, and leave passwords and non-text inputs alone.
  const typing = (event: Event) => {
    const target = event.target
    if (
      target instanceof win.HTMLElement &&
      ownsCompanionTarget(scope, target) &&
      !target.closest('[data-au-sensitive]') &&
      (target.matches('input:not([type]),input[type="text"],input[type="search"],textarea') ||
        (target.isContentEditable && !target.matches('input')))
    )
      onTyping?.()
  }
  const invalid = (event: Event) => {
    const target = event.target
    if (
      target instanceof win.Element &&
      ownsCompanionTarget(scope, target) &&
      !target.closest('input[type="password"],[data-au-sensitive]')
    )
      react('invalid')
  }
  const disabled = (event: Event) => {
    if (
      !(event.target instanceof win.Element) ||
      event.target.closest('input[type="password"],[data-au-sensitive]')
    )
      return
    const control = event.target.closest(':disabled,[aria-disabled="true"]')
    if (!control || !scope.contains(control) || !ownsCompanionTarget(scope, event.target)) return
    if (
      event.type === 'pointerdown' &&
      ((event as PointerEvent).isPrimary === false || (event as PointerEvent).button > 0)
    )
      return
    if (
      event instanceof win.KeyboardEvent &&
      (event.target.matches('input[type="text"],input:not([type]),textarea') ||
        event.repeat ||
        (event.key !== ' ' && event.key !== 'Enter'))
    )
      return
    react('disabled')
  }
  const receive = (event: Event) => {
    if (event.target !== scope) return
    const type = (event as CustomEvent<CompanionEvent>).detail
    if (supported.has(type)) react(type)
  }
  // The native invalid event does not bubble. Disabled buttons may not emit click.
  scope.addEventListener('invalid', invalid, true)
  scope.addEventListener('pointerdown', disabled, true)
  scope.addEventListener('keydown', disabled, true)
  scope.addEventListener(channel, receive)
  if (onTyping) scope.addEventListener('input', typing)
  return () => {
    scope.removeEventListener('invalid', invalid, true)
    scope.removeEventListener('pointerdown', disabled, true)
    scope.removeEventListener('keydown', disabled, true)
    scope.removeEventListener(channel, receive)
    if (onTyping) scope.removeEventListener('input', typing)
  }
}

export type Reaction = CompanionEvent | 'hello'
type ScheduledReaction = Reaction | 'typing'
const priority = {
  typing: -1,
  hello: 0,
  loading: 1,
  empty: 2,
  info: 2,
  disabled: 3,
  upload: 4,
  download: 4,
  copied: 4,
  success: 5,
  saved: 6,
  warning: 7,
  invalid: 8,
  error: 9,
} as const

/**
 * Coalesce a burst into a single reaction with a fixed deadline. A trailing-only
 * debounce would never fire during continuous validation. At most two timers
 * are alive, regardless of event volume.
 */
export function createReactions(show: (event: ScheduledReaction | null) => void) {
  const last = new Map<ScheduledReaction, number>()
  let pending: ScheduledReaction | null = null
  let fromMount = false
  let active: ScheduledReaction | null = null
  let batch: ReturnType<typeof setTimeout> | undefined
  let expiry: ReturnType<typeof setTimeout> | undefined
  function expire() {
    // A continuous edit extends the current pose without rendering or
    // allocating a new timer for each input event.
    if (active === 'typing') {
      const remaining = 1300 - (performance.now() - last.get(active)!)
      if (remaining > 0) {
        expiry = setTimeout(expire, Math.ceil(remaining))
        return
      }
    }
    active = null
    show(null)
  }
  function flush() {
    const next = pending
    pending = null
    fromMount = false
    batch = undefined
    if (!next) return
    active = next
    last.set(next, performance.now())
    show(next)
    clearTimeout(expiry)
    expiry = setTimeout(expire, next === 'typing' ? 1300 : 1900)
  }
  return {
    hasPending: () => pending !== null,
    // Only a stale mount signal or typing burst yields to a newer request.
    // Fresh validation and save outcomes retain their original priority.
    beginManual() {
      if (pending === 'typing' || fromMount) {
        clearTimeout(batch)
        batch = undefined
        pending = null
        fromMount = false
      }
      if (active === 'typing') {
        clearTimeout(expiry)
        expiry = undefined
        active = null
        show(null)
      }
    },
    offer(next: ScheduledReaction, early = false) {
      if (next === pending && !early) fromMount = false
      if (pending && priority[pending] >= priority[next]) return
      const now = performance.now()
      if (next === 'typing') {
        if (active === 'typing') {
          last.set(next, now)
          return
        }
      } else if (now - (last.get(next) ?? -Infinity) < (next === 'hello' ? 800 : 2200)) return
      // A confirmed save supersedes the previous validation warning once
      // its batch has finished, even after a very fast correction.
      if (
        active &&
        next !== 'saved' &&
        next !== 'success' &&
        priority[next] < priority[active] &&
        now - last.get(active)! < 500
      )
        return
      pending = next
      fromMount = early
      if (batch === undefined) batch = setTimeout(flush, next === 'hello' ? 0 : 85)
    },
    dispose() {
      clearTimeout(batch)
      clearTimeout(expiry)
    },
  }
}
