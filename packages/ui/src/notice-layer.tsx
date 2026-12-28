import { useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ThemeProvider } from './provider'

interface Entry {
  element: HTMLElement
  order: number
  onRoom: (fits: boolean) => void
}
interface Span {
  left: number
  right: number
  bottom: number
}

const edge = 18
const gap = 10
let last = 0
export const nextOrder = () => ++last

// A modal blocks its document, including sibling React roots, but does not
// own the UI of an embedded preview or another window.
const layers = new WeakMap<Document, ReturnType<typeof createLayer>>()
function layerFor(doc: Document) {
  let layer = layers.get(doc)
  if (!layer) {
    layer = createLayer(doc)
    layers.set(doc, layer)
  }
  return layer
}

function createLayer(doc: Document) {
  const modals: HTMLDialogElement[] = []
  const watchers = new Set<() => void>()
  const changed = () => watchers.forEach((run) => run())
  function watch(run: () => void) {
    watchers.add(run)
    return () => {
      watchers.delete(run)
    }
  }
  // A dialog may disappear from the DOM before React runs its cleanup.
  function topmost() {
    for (let i = modals.length - 1; i >= 0; i--) {
      const dialog = modals[i]
      if (dialog.ownerDocument === doc && dialog.isConnected && dialog.open) return dialog
    }
    return null
  }
  function enter(dialog: HTMLDialogElement) {
    let entered = true
    modals.push(dialog)
    dialog.addEventListener('close', changed)
    changed()
    return () => {
      if (!entered) return
      entered = false
      modals.splice(modals.lastIndexOf(dialog), 1)
      dialog.removeEventListener('close', changed)
      changed()
    }
  }

  const stack: Entry[] = []
  const win = doc.defaultView
  let sizes: ResizeObserver | undefined

  function arrange() {
    if (!win || !stack.length) return
    const view = win.visualViewport
    const width = doc.documentElement.clientWidth || win.innerWidth
    const left = view?.offsetLeft ?? 0
    const right = Math.max(0, width - left - (view?.width ?? width))
    const height = view?.height ?? win.innerHeight
    const floor = height - edge

    // First apply all viewport constraints, then measure the wrapped messages.
    // Pan offsets are separate from the animated top of each row.
    for (const { element } of stack) {
      const style = element.style
      style.setProperty('--au-notice-left', left + 'px')
      style.setProperty('--au-notice-right', right + 'px')
      style.setProperty('--au-notice-y', (view?.offsetTop ?? 0) + 'px')
      style.setProperty('--au-notice-height', height + 'px')
    }
    const shown: Span[] = []
    const waiting: Span[] = []
    for (const { element, onRoom } of stack) {
      const { left, right } = element.getBoundingClientRect()
      const beside = (other: Span) => left < other.right && right > other.left
      const top = shown.filter(beside).reduce((y, other) => Math.max(y, other.bottom + gap), edge)
      const bottom = top + element.offsetHeight
      // Toasts and notifications may share a row. Never skip a waiting message
      // in the same column. An oversized first message has a scrollable body.
      const fits = !waiting.some(beside) && (top === edge || bottom <= floor)
      element.style.top = top + 'px'
      element.toggleAttribute('data-waiting', !fits)
      ;(fits ? shown : waiting).push({ left, right, bottom })
      onRoom(fits)
    }
  }

  function listen(add: boolean) {
    const change = add ? 'addEventListener' : 'removeEventListener'
    win?.[change]('resize', arrange)
    win?.visualViewport?.[change]('resize', arrange)
    win?.visualViewport?.[change]('scroll', arrange)
  }

  function add(entry: Entry) {
    stack.push(entry)
    stack.sort((a, b) => a.order - b.order)
    if (stack.length === 1) {
      listen(true)
      if (win?.ResizeObserver) sizes = new win.ResizeObserver(arrange)
    }
    sizes?.observe(entry.element)
    arrange()
    return () => {
      const index = stack.indexOf(entry)
      if (index === -1) return
      stack.splice(index, 1)
      sizes?.unobserve(entry.element)
      if (!stack.length) {
        listen(false)
        sizes?.disconnect()
        sizes = undefined
      } else arrange()
    }
  }
  return { watch, topmost, enter, add }
}

/** Call after showModal(). Release on close and when the dialog leaves the tree. */
export function enterModal(dialog: HTMLDialogElement) {
  return layerFor(dialog.ownerDocument).enter(dialog)
}

const idle = () => () => {}
const none = () => null
export function useTopModal(owner?: Document) {
  const layer = owner && layerFor(owner)
  return useSyncExternalStore(layer?.watch ?? idle, layer?.topmost ?? none, none)
}

/** Order survives a move between surfaces, so the pile does not reshuffle. */
export function enterStack(element: HTMLElement, order: number, onRoom: Entry['onRoom']) {
  return layerFor(element.ownerDocument).add({ element, order, onRoom })
}

/** A dialog may use another theme, so the notice brings its own along. */
export function NoticeSurface({ modal, children }: { modal: Element | null; children: ReactNode }) {
  if (!modal) return children
  return createPortal(<ThemeProvider className="au-notice-scope">{children}</ThemeProvider>, modal)
}
