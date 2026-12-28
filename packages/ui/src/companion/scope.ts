import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  createReactions,
  listenToCompanion,
  ownsCompanionTarget,
  registerCompanionScope,
  type CompanionEvent,
  type Reaction,
} from './events'

const useDOMEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Only focus and element kind matter. A focused password input can become
// type=text when its reveal button is used. Keep the latch until focus leaves.
export function useSensitiveFocus(source: HTMLElement | null | undefined, watch: boolean) {
  const [session, setSession] = useState<{ scope: HTMLElement; token: object } | null>(null)
  const holding = useRef<HTMLElement | null>(null)
  // Once latched, keep observing focus changes while the artwork is offscreen.
  const scope = watch || session?.scope === source ? source : null
  // Wait for all sibling layout effects to register their boundaries before
  // deciding who owns an already-focused field (including autoFocus).
  useEffect(() => {
    // Starting and ending a drag both change the listening scope. Do not
    // schedule a React render just to clear an already empty latch.
    if (holding.current && holding.current !== scope) {
      holding.current = null
      setSession(null)
    }
    if (!scope) return
    const doc = scope.ownerDocument
    const win = doc.defaultView
    if (!win) return
    let latched: Element | null = null
    let removal: MutationObserver | undefined
    const sync = (target: EventTarget | null) => {
      const next =
        target instanceof win.Element &&
        ownsCompanionTarget(scope, target) &&
        (target === latched || target.closest('input[type="password"],[data-au-sensitive]'))
          ? target
          : null
      if (next === latched) return
      const wasActive = !!latched
      latched = next
      if (!!next === wasActive) return
      holding.current = next ? scope : null
      setSession(next ? { scope, token: {} } : null)
      if (next) {
        // Removing a focused control does not always dispatch focusout.
        removal = new win.MutationObserver(() => {
          if (latched && !scope.contains(latched)) sync(doc.activeElement)
        })
        removal.observe(scope, { childList: true, subtree: true })
      } else removal?.disconnect()
    }
    const enter = (event: FocusEvent) => sync(event.target)
    const leave = (event: FocusEvent) => sync(event.relatedTarget)
    sync(doc.activeElement)
    scope.addEventListener('focusin', enter, true)
    scope.addEventListener('focusout', leave, true)
    return () => {
      removal?.disconnect()
      scope.removeEventListener('focusin', enter, true)
      scope.removeEventListener('focusout', leave, true)
    }
  }, [scope])
  return session?.scope === scope ? session : null
}

type Notice = { id: string; reaction: Reaction } | { id: string; reaction: 'typing' }

export function useCompanionSignals(
  scope: HTMLElement | null | undefined,
  observed: boolean,
  active: boolean,
  id: string,
  typing: boolean,
  enabled: string,
  acceptInitialInvalid: boolean,
) {
  const [notice, setNotice] = useState<Notice | null>(null)
  const current = useRef(false)
  const queue = useRef<ReturnType<typeof createReactions> | null>(null)
  const initial = useRef<{ scope: HTMLElement; events: Set<CompanionEvent> } | undefined>(undefined)
  const earlyInvalid = useRef<HTMLElement | null>(null)
  // Native validation can happen between the first DOM commit and the first
  // intersection result. Keep a single flag, never the field or an event payload.
  useDOMEffect(() => {
    if (!acceptInitialInvalid || !scope?.isConnected || earlyInvalid.current !== scope)
      earlyInvalid.current = null
    if (observed || !acceptInitialInvalid || !scope?.isConnected) return
    const remember = (event: Event) => {
      const target = event.target
      const doc = scope.ownerDocument
      if (
        !doc.hidden &&
        doc.defaultView &&
        target instanceof doc.defaultView.Element &&
        ownsCompanionTarget(scope, target) &&
        !target.closest('[hidden],[aria-hidden="true"],input[type="password"],[data-au-sensitive]')
      )
        earlyInvalid.current = scope
    }
    scope.addEventListener('invalid', remember, true)
    return () => scope.removeEventListener('invalid', remember, true)
  }, [scope, observed, acceptInitialInvalid])
  useDOMEffect(() => {
    if (initial.current?.scope !== scope) initial.current = undefined
    if (current.current) {
      current.current = false
      setNotice(null)
    }
    const reactions = active
      ? createReactions((next) => {
          current.current = !!next
          setNotice(next ? { id, reaction: next } : null)
        })
      : null
    queue.current = reactions
    const receive = (event: CompanionEvent) => {
      if (!observed && scope) {
        if (initial.current?.scope !== scope) initial.current = { scope, events: new Set() }
        initial.current.events.add(event)
      } else if (
        event === 'invalid' ||
        event === 'disabled' ||
        event === 'saved' ||
        enabled.includes('|' + event + '|')
      ) {
        reactions?.offer(event)
      }
    }
    // Register the boundary even while inactive. Hidden or sleeping pets must
    // not redirect their messages to an unrelated parent workspace.
    const unregister = scope && registerCompanionScope(scope, receive)
    const detach =
      scope &&
      reactions &&
      listenToCompanion(scope, receive, typing ? () => reactions.offer('typing') : undefined)
    if (observed && initial.current) {
      if (initial.current.scope === scope) for (const event of initial.current.events) receive(event)
      initial.current = undefined
    }
    if (observed && earlyInvalid.current) {
      if (earlyInvalid.current === scope) reactions?.offer('invalid', true)
      earlyInvalid.current = null
    }
    return () => {
      detach?.()
      unregister?.()
      queue.current = null
      reactions?.dispose()
    }
  }, [scope, observed, active, id, typing, enabled])
  return { notice, queue }
}
