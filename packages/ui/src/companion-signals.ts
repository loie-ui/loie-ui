import { useEffect, useRef, type RefObject } from 'react'
import { notifyCompanionFrom, type CompanionEvent } from './companion/events'

/**
 * Report a semantic transition once, after the host and its scope commit.
 * A streaming message can change text every render without changing status.
 * No field value, message, exception, filename or clipboard content enters
 * the companion channel. Portals supply an anchor at their original position.
 */
export function useCompanionSignal<T extends HTMLElement>(
  signal: CompanionEvent | null,
  surface?: RefObject<HTMLElement | null>,
) {
  const source = useRef<T>(null)
  useEffect(() => {
    const node = source.current
    if (!node || !signal) return
    if (surface && (!surface.current || surface.current.hasAttribute('data-waiting'))) return
    notifyCompanionFrom(node, signal)
  }, [signal, surface])
  return source
}
