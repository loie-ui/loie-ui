// Both portraits and sheets use the same trusted, project-local filename grammar.
export function portraitPath(path?: string) {
  return typeof path === 'string' && /^\.\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.png$/.test(path)
    ? path
    : undefined
}

export function sameProjectBase(doc: Document) {
  try {
    const base = new URL(doc.baseURI)
    return (
      ['http:', 'https:', 'file:'].includes(base.protocol) &&
      base.protocol === doc.location.protocol &&
      base.host === doc.location.host
    )
  } catch {
    return false
  }
}

export const legacyMotionNames = [
  'idle',
  'hello',
  'guard',
  'saved',
  'invalid',
  'disabled',
  'equip',
  'sleep',
  'peek',
  'lift',
  'tug',
] as const
// Match the immutable container 4 slot order. Indexed clips never supply paths.
export const performanceNames = [
  'typing',
  'nod',
  'bow',
  'heart',
  'peace',
  'wink',
  'think',
  'write',
  'read',
  'point',
  'send',
  'applause',
  'idea',
  'surprise',
  'headphones',
  'stretch',
  'tea',
  'yawn',
  'dance',
] as const
// Container 5 appends new slots. Keep existing byte offsets stable.
export const idleMotionNames = [
  'ribbon',
  'hair',
  'tie',
  'cuffs',
  'button',
  'breeze',
  'skyline',
  'balance',
  'sway',
  'shoes',
  'daydream',
  'drowsy',
  'shiver',
  'fan',
  'hands',
  'listen',
  'petal',
  'bird',
  'painting',
  'bubbles',
] as const
export const reactionMotionNames = [
  'password',
  'error',
  'warning',
  'success',
  'info',
  'loading',
  'empty',
  'copied',
  'upload',
  'download',
] as const
// The host owns the choreography. A pack can fill fixed slots, never
// provide ordering, callbacks or a playlist of its own.
export const routineMotionNames = [
  'routine01',
  'routine02',
  'routine03',
  'routine04',
  'routine05',
  'routine06',
  'routine07',
  'routine08',
  'routine09',
  'routine10',
] as const
export const showMotionNames = ['hearing', 'sidestep', ...routineMotionNames] as const
export const extendedMotionNames = [
  ...performanceNames,
  ...idleMotionNames,
  ...reactionMotionNames,
  ...showMotionNames,
] as const
export const motionNames = [...legacyMotionNames, ...extendedMotionNames] as const
export type MotionName = (typeof motionNames)[number]
