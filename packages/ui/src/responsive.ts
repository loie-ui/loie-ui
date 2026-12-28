import { useMemo, useSyncExternalStore } from 'react'

export const breakpoints = { xs: 0, sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1600 } as const
export type Breakpoint = keyof typeof breakpoints
export type ResponsiveValue<T> = Partial<Record<Breakpoint, T>>

/** Reacts to a viewport query after hydration. No subscriptions are created during SSR. */
export function useMediaQuery(query: string, initial = false) {
  const state = useMemo(() => {
    const media = typeof window === 'undefined' ? undefined : window.matchMedia?.(query)
    return {
      read: () => media?.matches ?? initial,
      server: () => initial,
      subscribe(cb: () => void) {
        media?.addEventListener('change', cb)
        return () => media?.removeEventListener('change', cb)
      },
    }
  }, [query, initial])
  return useSyncExternalStore(state.subscribe, state.read, state.server)
}
const thresholds = Object.keys(breakpoints) as Breakpoint[]
const read = () =>
  thresholds.reduce<Breakpoint>((last, key) => (window.innerWidth >= breakpoints[key] ? key : last), 'xs')
function listen(fn: () => void) {
  window.addEventListener('resize', fn)
  return () => window.removeEventListener('resize', fn)
}
export function useBreakpoint(serverValue: Breakpoint = 'xs'): Breakpoint {
  return useSyncExternalStore(listen, read, () => serverValue)
}
export function atBreakpoint<T>(value: ResponsiveValue<T>, current: Breakpoint, fallback: T) {
  let result = fallback
  for (const bp of thresholds) {
    if (value[bp] != null) result = value[bp] as T
    if (bp === current) break
  }
  return result
}
