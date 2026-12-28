import { record, requirePack } from './guards'
import {
  MAX_PACK_BYTES,
  REPERTOIRE_ACTIONS,
  IDLE_ACTIONS,
  REACTION_ACTIONS,
  SHOW_ACTIONS,
  type CharacterMotion,
  type IndexedClip,
  type MotionName,
  type PixelSlot,
} from './types'

const variants = ['chibi', 'classic'] as const
const actions = [
  'idle',
  'hello',
  'guard',
  'saved',
  'invalid',
  'disabled',
  'equip',
  'sleep',
  'peek',
] as const satisfies readonly MotionName[]
// Keep the original nine-slot table frozen for both proportions of v2.
// Container 3 appends two slots to EACH track, before the next track starts.
const carryActions = [...actions, 'lift', 'tug'] as const satisfies readonly MotionName[]
const repertoireActions = [...carryActions, ...REPERTOIRE_ACTIONS] as const
const ambientActions = [...IDLE_ACTIONS, ...REACTION_ACTIONS] as const

const paletteSize = 256 * 4
export { paletteSize as MOTION_PALETTE_BYTES }
const slotSize = 6
type Grid = Pick<IndexedClip, 'width' | 'height' | 'frames' | 'fps'>
type Slot = { variant: keyof CharacterMotion; action: MotionName; field: string; index: number }
type Entry<T extends Grid> = Slot & { grid: T; offset: number }
interface Plan<T extends Grid> {
  entries: Entry<T>[]
  size: number
  carry: boolean
  repertoire: boolean
}

function slots(names: readonly MotionName[], start = 0): Slot[] {
  return variants.flatMap((variant) =>
    names.map((action) => ({
      variant,
      action,
      field: 'motion.' + variant + '.' + action,
      index: start++,
    })),
  )
}
// Unlike v3, v4 appends after BOTH existing tracks. This preserves the
// exact byte offsets of all 22 v3 slots, even for a pack with no grips.
const originalSlots = slots(actions)
const carrySlots = slots(carryActions)
const repertoireSlots = [...carrySlots, ...slots(REPERTOIRE_ACTIONS, carrySlots.length)]
// Keep the 20+10 daily blocks together. The two 12-slot show blocks
// follow both daily blocks, so the classic ribbon remains at byte 572.
const dailySlots = [...repertoireSlots, ...slots(ambientActions, repertoireSlots.length)]
const ambientSlots = [...dailySlots, ...slots(SHOW_ACTIONS, dailySlots.length)]
const tables = { 2: originalSlots, 3: carrySlots, 4: repertoireSlots, 5: ambientSlots }
const allowedNames = {
  2: actions,
  3: carryActions,
  4: repertoireActions,
  5: [...repertoireActions, ...ambientActions, ...SHOW_ACTIONS],
}
type Version = keyof typeof tables
export const motionTableSize = originalSlots.length * slotSize
export const carryTableSize = carrySlots.length * slotSize
export const repertoireTableSize = repertoireSlots.length * slotSize
export const ambientTableSize = ambientSlots.length * slotSize
const tableVersions = new Map<number, Version>([
  [motionTableSize, 2],
  [carryTableSize, 3],
  [repertoireTableSize, 4],
  [ambientTableSize, 5],
])

/** Check own slots only. The encoder validates their shape separately and
 * must not invoke any author-provided getter while choosing the format. */
function hasAny(motion: unknown, names: readonly MotionName[]) {
  if (typeof motion !== 'object' || !motion) return false
  return variants.some((variant) => {
    const track = Object.getOwnPropertyDescriptor(motion, variant)?.value
    return track && names.some((name) => Object.hasOwn(track, name))
  })
}
export function motionFeatures(motion: unknown) {
  return {
    motion: motion !== undefined,
    carry: hasAny(motion, ['lift', 'tug']),
    repertoire: hasAny(motion, REPERTOIRE_ACTIONS),
    ambient: hasAny(motion, ambientActions) || hasAny(motion, SHOW_ACTIONS),
  }
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
}

function dimensions(raw: Record<string, unknown>, field: string): Grid {
  const { width, height, frames, fps } = raw
  requirePack(
    integer(width, 32, 256) && integer(height, 32, 256),
    'DIMENSIONS',
    field,
    'Motion frame sides must be 32 to 256 pixels',
  )
  requirePack(
    integer(frames, 2, 64) && integer(fps, 6, 24) && frames <= 8 * fps,
    'MOTION_TIMING',
    field,
    'Expected 2 to 64 frames at 6 to 24 fps for at most eight seconds',
  )
  return { width, height, frames, fps }
}

// One ordering and budget calculation for both directions. Offsets are
// implicit. The untrusted file never supplies a pointer or a stride.
function plan<T extends Grid>(
  portraits: ReadonlySet<PixelSlot>,
  version: Version,
  read: (slot: Slot) => T | undefined,
): Plan<T> {
  const entries: Entry<T>[] = []
  let size = 0
  const idles = new Map<keyof CharacterMotion, Grid>()
  for (const slot of tables[version]) {
    const { variant, action, field } = slot
    const grid = read(slot)
    if (!grid) continue
    if (action === 'idle') idles.set(variant, grid)
    const idle = idles.get(variant)
    requirePack(idle, 'MOTION_IDLE', field, 'Each motion track must include idle')
    requirePack(
      idle.width === grid.width && idle.height === grid.height,
      'DIMENSIONS',
      field,
      'Frame dimensions must agree within a track',
    )
    if (action === 'equip' || action === 'guard')
      requirePack(
        portraits.has(variant === 'chibi' ? 'mecha-chibi' : 'mecha'),
        'SLOTS',
        field,
        'Armor motion requires an armor portrait',
      )
    entries.push({ ...slot, grid, offset: size })
    size += paletteSize + grid.width * grid.height * grid.frames
    requirePack(size <= MAX_PACK_BYTES, 'SIZE', 'motion', 'Motion exceeds the total file budget')
  }
  requirePack(entries.length > 0, 'MOTION_IDLE', 'motion', 'At least one track with idle is required')
  const carry = entries.some(({ action }) => action === 'lift' || action === 'tug')
  const repertoire = entries.some(
    ({ index }) => index >= carrySlots.length && index < repertoireSlots.length,
  )
  requirePack(
    version !== 3 || carry,
    'CAPABILITY',
    'motion',
    'Container 3 requires at least one lift or tug clip',
  )
  requirePack(
    version !== 4 || repertoire,
    'CAPABILITY',
    'motion',
    'Container 4 requires at least one repertoire clip',
  )
  requirePack(
    version !== 5 || entries.some(({ index }) => index >= repertoireSlots.length),
    'CAPABILITY',
    'motion',
    'Container 5 requires an idle variation, reaction or show clip',
  )
  return { entries, size, carry, repertoire }
}

export function prepareMotion(input: unknown, portraits: ReadonlySet<PixelSlot>, version: Version) {
  const source = record(input, variants, 'motion', true)
  const allowed = allowedNames[version]
  const tracks = new Map<keyof CharacterMotion, Record<string, unknown>>()
  for (const variant of variants) {
    if (!Object.hasOwn(source, variant)) continue
    const track = record(source[variant], allowed, 'motion.' + variant, true)
    requirePack(Object.hasOwn(track, 'idle'), 'MOTION_IDLE', 'motion.' + variant, 'Missing idle clip')
    tracks.set(variant, track)
  }
  return plan(portraits, version, ({ variant, action, field }) => {
    const track = tracks.get(variant)
    if (!track || !Object.hasOwn(track, action)) return
    const raw = record(track[action], ['width', 'height', 'frames', 'fps', 'palette', 'indices'], field)
    const grid = dimensions(raw, field)
    const { palette, indices } = raw
    requirePack(
      palette instanceof Uint8Array && palette.byteLength === paletteSize,
      'MOTION_PALETTE',
      field + '.palette',
      'Expected 256 RGBA8 entries',
    )
    requirePack(
      indices instanceof Uint8Array && indices.byteLength === grid.width * grid.height * grid.frames,
      'MOTION_INDICES',
      field + '.indices',
      'Unexpected motion index count',
    )
    return { ...grid, palette, indices }
  })
}

export function inspectMotion(view: DataView, portraits: ReadonlySet<PixelSlot>) {
  const version = tableVersions.get(view.byteLength)
  requirePack(version, 'LENGTH', 'motion', 'Unexpected size table')
  return plan(portraits, version, ({ index, field }) => {
    const start = index * slotSize
    const width = view.getUint16(start, true)
    const height = view.getUint16(start + 2, true)
    const frames = view.getUint8(start + 4)
    const fps = view.getUint8(start + 5)
    if (!(width || height || frames || fps)) return
    return dimensions({ width, height, frames, fps }, field)
  })
}

// Only scan the bounded index planes. No full-color expansion or media
// decoder is required to prove that every frame contains a visible pixel.
function checkPixels(entry: Entry<Grid>, body: Uint8Array) {
  const {
    field,
    offset,
    grid: { width, height, frames },
  } = entry
  let hasClear = false
  for (let p = offset; p < offset + paletteSize; p += 4) {
    if (body[p + 3]) continue
    hasClear = true
    requirePack(
      (body[p] | body[p + 1] | body[p + 2]) === 0,
      'MOTION_PALETTE',
      field + '.palette',
      'Transparent entries must have zero RGB values',
    )
  }
  requirePack(hasClear, 'MOTION_PALETTE', field + '.palette', 'A transparent entry is required')
  const stride = width * height
  for (let frame = 0; frame < frames; frame++) {
    let p = offset + paletteSize + frame * stride
    const end = p + stride
    while (p < end && body[offset + body[p] * 4 + 3] === 0) p++
    requirePack(p < end, 'TRANSPARENT', field + '.frames.' + frame, 'Motion frames must not be empty')
  }
}

export function writeMotion(layout: Plan<IndexedClip>, view: DataView, body: Uint8Array) {
  for (const entry of layout.entries) {
    const { grid, index, offset } = entry
    const start = index * slotSize
    view.setUint16(start, grid.width, true)
    view.setUint16(start + 2, grid.height, true)
    view.setUint8(start + 4, grid.frames)
    view.setUint8(start + 5, grid.fps)
    body.set(grid.palette, offset)
    body.set(grid.indices, offset + paletteSize)
    checkPixels(entry, body)
  }
}

export function readMotion(
  layout: Plan<Grid>,
  body: Uint8Array,
  storage: 'copy' | 'view',
): CharacterMotion {
  for (const entry of layout.entries) checkPixels(entry, body)
  const range = (start: number, end: number) =>
    storage === 'copy' ? body.slice(start, end) : body.subarray(start, end)
  const motion: CharacterMotion = {}
  for (const { variant, action, offset, grid } of layout.entries) {
    const track = (motion[variant] ??= {})
    const start = offset + paletteSize
    track[action] = {
      ...grid,
      palette: range(offset, start),
      indices: range(start, start + grid.width * grid.height * grid.frames),
    }
  }
  return motion
}
