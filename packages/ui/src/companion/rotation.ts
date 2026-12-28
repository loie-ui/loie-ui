import { idleMotionNames } from './media'
import type { RenderTrack } from './atlas'

export type IdleRotation = boolean | { minDelay?: number; maxDelay?: number }
export type IdleAction = (typeof idleMotionNames)[number]
export type IdleInterval = readonly [number, number]

function delay(value: unknown, defaultValue: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(300000, Math.max(3000, Math.trunc(value)))
    : defaultValue
}
export function idleInterval(input?: IdleRotation): IdleInterval | undefined {
  if (!input || (input !== true && typeof input !== 'object')) return
  const lower = delay(input === true ? undefined : input.minDelay, 15000)
  const upper = delay(input === true ? undefined : input.maxDelay, 35000)
  return lower <= upper ? [lower, upper] : [upper, lower]
}

// Keep names only. Going offscreen can dispose the entire image cache without
// losing the current draw order. Broken sheets are retired for this set.
export function createIdleBag(track: RenderTrack) {
  const available = idleMotionNames.filter((name) => !!track[name])
  let remaining: IdleAction[] = []
  let last: IdleAction | undefined
  return {
    get size() {
      return available.length
    },
    draw() {
      if (!remaining.length) {
        remaining = available.slice()
        for (let i = remaining.length - 1; i > 0; --i) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[remaining[i], remaining[j]] = [remaining[j], remaining[i]]
        }
        const end = remaining.length - 1
        if (end > 0 && remaining[end] === last)
          [remaining[0], remaining[end]] = [remaining[end], remaining[0]]
      }
      last = remaining.pop()
      return last
    },
    discard(name: IdleAction) {
      const index = available.indexOf(name)
      if (index !== -1) available.splice(index, 1)
    },
  }
}
