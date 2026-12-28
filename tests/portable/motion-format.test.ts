// @vitest-environment node
import { createHash } from 'node:crypto'
import { crc32 } from 'node:zlib'
import { describe, expect, it, vi } from 'vitest'
import { createCharacterCollection } from '../../packages/characters/src/collection'
import {
  CARRY_HEADER_BYTES,
  CharacterPackError,
  decodeCharacterPack,
  encodeCharacterPack,
  MAX_PACK_BYTES,
  MOTION_HEADER_BYTES,
  MOTION_PALETTE_BYTES,
  REPERTOIRE_ACTIONS,
  REPERTOIRE_HEADER_BYTES,
  IDLE_ACTIONS,
  REACTION_ACTIONS,
  SHOW_ACTIONS,
  ROUTINE_ACTIONS,
  AMBIENT_HEADER_BYTES,
  type CharacterContent,
  type IndexedClip,
  type MotionName,
} from '../../packages/characters/src/index'
import { themeFromManifest, toCharacterSkin, toCharacterTheme } from '../../packages/characters/src/theme'
import { readOwnedCharacterPack } from '../../packages/characters/src/wire'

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
const carryActions = [...actions, 'lift', 'tug'] as const
const extra = [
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
] as const satisfies readonly MotionName[]
const daily = [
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
] as const satisfies readonly MotionName[]
const reaction = [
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
] as const satisfies readonly MotionName[]
const ambientActions = [...daily, ...reaction] as const
const routine = [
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
] as const satisfies readonly MotionName[]
const showActions = ['hearing', 'sidestep', ...routine] as const satisfies readonly MotionName[]
function clip(width = 32, height = 32, frames = 2, fps = 6): IndexedClip {
  const palette = new Uint8Array(1024)
  // Palette entry zero is visible. The transparent slot need not be first.
  palette.set([17, 127, 119, 255])
  const indices = new Uint8Array(width * height * frames).fill(255)
  for (let frame = 0; frame < frames; frame++) indices[(frame + 1) * width * height - 1] = 0
  return { width, height, frames, fps, palette, indices }
}

function sample(): CharacterContent {
  const colors = (bg: string, text: string) => ({
    bg,
    surface: bg,
    text,
    muted: text,
    line: '#768090',
    soft: bg,
    primary: text,
    'on-primary': bg,
    success: text,
    danger: text,
    focus: text,
    accent: '#704F80',
    gold: '#FCB153',
  })
  const light = colors('#FFFFFF', '#16263A')
  const dark = colors('#16263A', '#FFFFFF')
  const portrait = { width: 1, height: 1, pixels: Uint8Array.of(12, 75, 90, 255) }
  return {
    manifest: {
      format: 'aurelia.character',
      schema: { major: 1, minor: 1 },
      publisher: 'local',
      id: 'paper',
      version: '1.0.0',
      name: ['纸翼', 'Paper'],
      author: 'Studio',
      license: 'private-preview',
      required: ['palette.v1', 'motion.v1'],
      optional: ['portrait.v1', 'trim.future.v4'],
      appearance: { light, dark, radiusPx: 12, motif: 'wing' },
    },
    assets: { chibi: portrait, classic: portrait },
    motion: { chibi: { idle: clip() } },
  }
}

function reject(run: () => unknown, code: string, field?: string) {
  try {
    run()
  } catch (error) {
    expect(error).toBeInstanceOf(CharacterPackError)
    expect(error).toMatchObject(field ? { code, field } : { code })
    return
  }
  throw new Error('Missing rejection for ' + code)
}

function checksum(file: Buffer) {
  file.writeUInt32LE(crc32(file.subarray(16), crc32(file.subarray(0, 12))), 12)
  return file
}

// Independently construct both headers and the payload, using native CRC.
// A reader and writer with the same layout bug must not pass this check.
function binary(source: CharacterContent, pad = 0, container: 2 | 3 | 4 | 5 = 2) {
  const raw = Buffer.from(JSON.stringify(source.manifest))
  const header = Buffer.alloc([0, 32, 140, 164, 392, 896][container])
  header.write('AURPACK')
  header[7] = container
  header.writeUInt32LE(raw.length + pad, 8)
  const chunks: Uint8Array[] = [header, raw, Buffer.alloc(pad, 32)]
  for (const [i, k] of (['chibi', 'classic', 'mecha', 'mecha-chibi'] as const).entries()) {
    const image = source.assets[k]
    if (!image) continue
    header.writeUInt16LE(image.width, 16 + 4 * i)
    header.writeUInt16LE(image.height, 18 + 4 * i)
    chunks.push(image.pixels)
  }
  let ptr = 32
  for (const group of container === 5
    ? [carryActions, extra, ambientActions, showActions]
    : container === 4
      ? [carryActions, extra]
      : [container === 3 ? carryActions : actions])
    for (const variant of ['chibi', 'classic'] as const)
      for (const action of group) {
        const item = source.motion?.[variant]?.[action]
        if (item) {
          header.writeUInt16LE(item.width, ptr)
          header.writeUInt16LE(item.height, ptr + 2)
          header[ptr + 4] = item.frames
          header[ptr + 5] = item.fps
          chunks.push(item.palette, item.indices)
        }
        ptr += 6
      }
  return checksum(Buffer.concat(chunks))
}

describe('container 2 · fixed grid of bounded indexed clips', () => {
  it('preserves the exact pre-carry bytes of single- and double-track files', () => {
    const data = sample()
    const digest = () => createHash('sha256').update(encodeCharacterPack(data)).digest('hex')
    expect(digest()).toBe('8e55bca026f93ef8c3f0adc2d52ea060ce48f40dddbae218439ca1abc075f35a')
    data.motion!.classic = { idle: clip(43, 32), peek: clip(43, 32, 4, 12) }
    expect(digest()).toBe('9bb7ef61693e72a02e2e8aa94e322e8f26a6fb7d9f395bf4ebd737e2af9af968')
    const legacy = binary(data)
    expect(Buffer.from(encodeCharacterPack(decodeCharacterPack(legacy))).equals(legacy)).toBe(true)
  })

  it('can borrow all clip and portrait planes but never aliases public results or another snapshot', () => {
    const content = sample()
    content.motion!.classic = { idle: clip(36, 40), hello: clip(36, 40) }
    const bytes = encodeCharacterPack(content)
    const snapshot = bytes.slice()
    const privateView = readOwnedCharacterPack(snapshot)
    const decoded = decodeCharacterPack(snapshot)
    expect(privateView).toEqual(decoded)
    const planes = (pack: typeof decoded) => [
      ...Object.values(pack.assets).map((image) => image.pixels),
      ...Object.values(pack.motion!).flatMap((track) =>
        Object.values(track).flatMap((clip) => [clip.palette, clip.indices]),
      ),
    ]
    const views = planes(privateView)
    const copies = planes(decoded)
    expect(views.length).toBe(8)
    expect(new Set(copies.map((plane) => plane.buffer)).size).toBe(copies.length)
    let offset = snapshot.length - views.reduce((total, p) => total + p.byteLength, 0)
    for (const [i, plane] of views.entries()) {
      expect(plane.buffer).toBe(snapshot.buffer)
      expect(plane.byteOffset).toBe(offset)
      expect(copies[i].buffer).not.toBe(snapshot.buffer)
      offset += plane.length
    }
    expect(offset).toBe(snapshot.length)
    privateView.motion!.classic!.hello!.indices[0] = 3
    expect(decoded.motion!.classic!.hello!.indices[0]).toBe(255)
    expect(readOwnedCharacterPack(bytes)).toEqual(decoded)
  })

  it('enforces identical validation on corrupt motion, palette, timing and sizing in both readers', () => {
    const content = sample()
    const damaged = encodeCharacterPack(content)
    damaged[damaged.length - 1] ^= 1
    const corrupted = (patch: Partial<IndexedClip>) => {
      const input = sample()
      Object.assign(input.motion!.chibi!.idle!, patch)
      return new Uint8Array(binary(input))
    }
    for (const read of [readOwnedCharacterPack, decodeCharacterPack]) {
      reject(() => read(damaged), 'CHECKSUM')
      reject(() => read(damaged.slice(0, 138)), 'LENGTH')
      reject(() => read(corrupted({ width: 257 })), 'DIMENSIONS')
      reject(() => read(corrupted({ fps: 5 })), 'MOTION_TIMING')
      reject(() => read(corrupted({ palette: new Uint8Array(1024).fill(255) })), 'MOTION_PALETTE')
      reject(() => read(corrupted({ indices: new Uint8Array(2048).fill(255) })), 'TRANSPARENT')
    }
  })

  it('round trips a sparse file from an unaligned Buffer without holding or modifying its storage', () => {
    const source = sample()
    const original = binary(source)
    expect(MOTION_HEADER_BYTES).toBe(140)
    expect(MOTION_PALETTE_BYTES).toBe(1024)
    expect(original[7]).toBe(2)
    const pooled = Buffer.concat([Buffer.alloc(7), original, Buffer.alloc(8)]).subarray(7, -8)
    const decoded = decodeCharacterPack(pooled)
    expect(decoded).toEqual({ ...source, warnings: ['trim.future.v4'] })
    const canonical = encodeCharacterPack(decoded)
    expect(canonical[7]).toBe(2)
    expect(canonical.length).toBe(original.length)
    expect(Buffer.from(canonical).equals(original)).toBe(true)
    pooled.fill(0)
    expect(decoded.motion!.chibi!.idle!.palette[3]).toBe(255)
    expect(decoded.motion!.chibi!.idle!.indices.at(-2)).toBe(255)
    expect(decoded.motion!.chibi!.idle!.indices.buffer).not.toBe(
      decoded.motion!.chibi!.idle!.palette.buffer,
    )
    decoded.motion!.chibi!.idle!.palette[3] = 0
    expect(decodeCharacterPack(canonical).motion!.chibi!.idle!.palette[3]).toBe(255)
  })

  it('keeps all eighteen actions in fixed order even when author keys arrive in reverse', () => {
    const data = sample()
    data.manifest.required = ['palette.v1', 'portrait.v1']
    data.manifest.optional = ['armor.v1', 'motion.v1']
    data.assets.mecha = data.assets.chibi
    data.assets['mecha-chibi'] = data.assets.classic
    let n = 1
    for (const variant of ['classic', 'chibi'] as const) {
      const track: Partial<Record<MotionName, IndexedClip>> = {}
      for (const action of [...actions].reverse()) {
        const item = clip(
          variant === 'chibi' ? 32 : 43,
          variant === 'chibi' ? 52 : 32,
          2 + (n % 3),
          6 + n,
        )
        item.palette[0] = n++
        track[action] = item
      }
      data.motion![variant] = track
    }
    const encoded = encodeCharacterPack(data)
    expect(Buffer.from(encoded).equals(binary(data))).toBe(true)
    const decoded = decodeCharacterPack(encoded)
    expect(decoded.warnings).toEqual([])
    for (const v of ['chibi', 'classic'] as const) {
      expect(Object.keys(decoded.motion![v]!)).toEqual(actions)
      for (const a of actions)
        expect(decoded.motion![v]![a]!.palette[0]).toBe(data.motion![v]![a]!.palette[0])
    }
  })

  it('rejects missing or unsupported motion capability declarations and retains the old static branch', () => {
    const data = sample()
    data.manifest.schema.minor = 0
    reject(() => decodeCharacterPack(binary(data)), 'SCHEMA')
    data.manifest.schema.minor = 1
    data.manifest.required = ['palette.v1']
    reject(() => decodeCharacterPack(binary(data)), 'CAPABILITY')
    data.manifest.required.push('motion.v2')
    reject(() => decodeCharacterPack(binary(data)), 'REQUIRED')
    data.manifest.required = ['palette.v1', 'motion.v1']
    delete data.motion
    reject(() => encodeCharacterPack(data), 'CAPABILITY')
    data.manifest.required = ['palette.v1']
    const still = encodeCharacterPack(data)
    expect(still[7]).toBe(1)
    expect(Object.hasOwn(decodeCharacterPack(still), 'motion')).toBe(false)
    const next = sample()
    next.manifest.optional = []
    next.assets = {}
    reject(() => decodeCharacterPack(binary(next)), 'CAPABILITY')
  })

  it('rejects missing idle, inconsistent tracks, and armor actions without armor portraits', () => {
    const data = sample()
    data.motion = {}
    reject(() => encodeCharacterPack(data), 'MOTION_IDLE')
    reject(() => decodeCharacterPack(binary(data)), 'MOTION_IDLE')
    data.motion = { classic: { hello: clip() } }
    reject(() => decodeCharacterPack(binary(data)), 'MOTION_IDLE')
    data.motion = { classic: { idle: clip(), hello: clip(32, 33) } }
    reject(() => decodeCharacterPack(binary(data)), 'DIMENSIONS')
    for (const action of ['equip', 'guard'] as const) {
      data.motion = { chibi: { idle: clip(), [action]: clip() } }
      reject(() => encodeCharacterPack(data), 'SLOTS')
      reject(() => decodeCharacterPack(binary(data)), 'SLOTS')
    }
  })

  it('checks every frame and all palette slots independently of the outer checksum', () => {
    const data = sample()
    const item = data.motion!.chibi!.idle!
    item.indices.fill(255, 1024)
    reject(() => encodeCharacterPack(data), 'TRANSPARENT', 'motion.chibi.idle.frames.1')
    reject(() => decodeCharacterPack(binary(data)), 'TRANSPARENT', 'motion.chibi.idle.frames.1')
    item.indices[2047] = 0
    item.palette[200] = 2
    reject(() => decodeCharacterPack(binary(data)), 'MOTION_PALETTE')
    item.palette.fill(255)
    reject(() => encodeCharacterPack(data), 'MOTION_PALETTE')
    reject(() => decodeCharacterPack(binary(data)), 'MOTION_PALETTE')
    item.palette = Uint8Array.of(0)
    reject(() => encodeCharacterPack(data), 'MOTION_PALETTE')
    item.palette = clip().palette
    item.indices = item.indices.subarray(0, 2047)
    reject(() => encodeCharacterPack(data), 'MOTION_INDICES')
    reject(() => decodeCharacterPack(binary(data)), 'LENGTH')
  })

  it('binds the CRC to metadata, timing, palette and indices, and rejects trailing data or truncated tables', () => {
    const bytes = binary(sample())
    const payload = 140 + bytes.readUInt32LE(8) + 8
    for (const index of [37, 140, payload, bytes.length - 1]) {
      const changed = Buffer.from(bytes)
      changed[index] ^= 1
      reject(() => decodeCharacterPack(changed), 'CHECKSUM')
    }
    const old = Buffer.from(bytes)
    old[7] = 1
    reject(() => decodeCharacterPack(checksum(old)), 'LENGTH')
    const unsupported = Buffer.from(bytes)
    unsupported[7] = 6
    reject(() => decodeCharacterPack(checksum(unsupported)), 'MAGIC')
    reject(() => decodeCharacterPack(bytes.subarray(0, 139)), 'LENGTH')
    reject(() => decodeCharacterPack(checksum(Buffer.concat([bytes, Buffer.alloc(1)]))), 'LENGTH')
    bytes[139] = 6
    reject(() => decodeCharacterPack(checksum(bytes)), 'DIMENSIONS')
  })

  it('requires whole finite dimensions, valid timing and a maximum duration of eight seconds', () => {
    for (const width of [31, 257, NaN, 33.3, Number.MAX_SAFE_INTEGER]) {
      const data = sample()
      data.motion!.chibi!.idle!.width = width
      reject(() => encodeCharacterPack(data), 'DIMENSIONS')
    }
    for (const [frames, fps] of [
      [1, 12],
      [65, 24],
      [2, 5],
      [2, 25],
      [49, 6],
      [64, 7],
    ]) {
      const data = sample()
      data.motion!.chibi!.idle = clip(32, 32, frames, fps)
      reject(() => encodeCharacterPack(data), 'MOTION_TIMING')
      reject(() => decodeCharacterPack(binary(data)), 'MOTION_TIMING')
    }
    const data = sample()
    data.motion!.chibi!.idle = clip(256, 256, 64, 8)
    const item = decodeCharacterPack(encodeCharacterPack(data)).motion!.chibi!.idle!
    expect(item.indices.length).toBe(256 * 256 * 64)
    expect(item.fps).toBe(8)
  })

  it('admits the exact combined byte bound, rejects one extra byte and oversized preflight claims', () => {
    const data = sample()
    const huge = clip(256, 256, 64, 8)
    data.motion = { chibi: { idle: huge, hello: huge, peek: huge, sleep: clip(256, 256, 63, 8) } }
    const length = 140 + Buffer.byteLength(JSON.stringify(data.manifest)) + 8 + 1024 * 4 + 256 * 256 * 255
    const full = binary(data, MAX_PACK_BYTES - length)
    expect(full.length).toBe(MAX_PACK_BYTES)
    expect(decodeCharacterPack(full).motion!.chibi!.sleep!.frames).toBe(63)
    reject(() => decodeCharacterPack(new Uint8Array(MAX_PACK_BYTES + 1)), 'SIZE')
    data.motion.chibi!.sleep = huge
    reject(() => encodeCharacterPack(data), 'SIZE')
    // Only the directory changes. Fail by calculated size before reading payload.
    full[32 + 7 * 6 + 4] = 64
    reject(() => decodeCharacterPack(full), 'SIZE')
  })

  it('does not consume extra metadata, unlisted names or executable author properties', () => {
    const data = sample()
    Object.assign(data.motion!.chibi!, { custom: clip() })
    reject(() => encodeCharacterPack(data), 'FIELDS')
    const getter = vi.fn()
    data.motion = { classic: { idle: clip() } }
    Object.defineProperty(data.motion.classic!.idle!, 'indices', { get: getter, enumerable: true })
    reject(() => encodeCharacterPack(data), 'FIELDS')
    expect(getter).not.toHaveBeenCalled()
    data.motion = { chibi: { idle: clip() } }
    Object.assign(data.motion.chibi!.idle!, { src: 'art.png' })
    reject(() => encodeCharacterPack(data), 'FIELDS')
    Object.assign(data.manifest, { motion: { src: 'art.png' } })
    reject(() => decodeCharacterPack(binary(data)), 'FIELDS')
  })
})

function carrying(): CharacterContent {
  const data = sample()
  data.manifest.schema.minor = 2
  data.manifest.version = '1.1.0'
  data.manifest.optional.push('carry.v1')
  data.motion!.chibi!.lift = clip()
  return data
}

const carryBinary = (source: CharacterContent, pad = 0) => binary(source, pad, 3)

describe('container 3 · optional carry motions', () => {
  it('selects the new format only for an actual lift or tug in either proportion', () => {
    expect(CARRY_HEADER_BYTES).toBe(164)
    for (const variant of ['chibi', 'classic'] as const) {
      for (const action of ['lift', 'tug'] as const) {
        const data = carrying()
        data.motion = { [variant]: { idle: clip(), [action]: clip(32, 32, 7, 9) } }
        if (action === 'tug') {
          data.manifest.optional.pop()
          data.manifest.required.push('carry.v1')
          data.manifest.schema.minor = 3
        }
        const bytes = encodeCharacterPack(data)
        expect(bytes[7]).toBe(3)
        const ptr = (variant === 'chibi' ? 86 : 152) + (action === 'tug' ? 6 : 0)
        expect([...bytes.subarray(ptr, ptr + 6)]).toEqual([32, 0, 32, 0, 7, 9])
        expect(Buffer.from(bytes).equals(carryBinary(data))).toBe(true)
        const decoded = decodeCharacterPack(bytes)
        expect(decoded).toEqual({ ...data, warnings: ['trim.future.v4'] })
        expect(encodeCharacterPack(decoded)).toEqual(bytes)
      }
    }
    const data = sample()
    data.manifest.schema.minor = 2
    expect(encodeCharacterPack(data)[7]).toBe(2)
    data.manifest.required = ['palette.v1']
    delete data.motion
    expect(encodeCharacterPack(data)[7]).toBe(1)
  })

  it('keeps all 22 slots in track order and separates public pixel planes from private snapshots', () => {
    const data = carrying()
    data.manifest.optional.push('armor.v1')
    data.assets.mecha = data.assets.chibi
    data.assets['mecha-chibi'] = data.assets.classic
    let n = 0
    for (const variant of ['classic', 'chibi'] as const) {
      const track: Partial<Record<MotionName, IndexedClip>> = {}
      for (const action of [...carryActions].reverse()) {
        const item = clip(variant === 'chibi' ? 32 : 43, 32, 2 + (n % 3), 6 + (n % 19))
        item.palette[0] = ++n
        track[action] = item
      }
      data.motion![variant] = track
    }
    const bytes = encodeCharacterPack(data)
    expect(Buffer.from(bytes).equals(carryBinary(data))).toBe(true)
    const snapshot = bytes.slice()
    const borrowed = readOwnedCharacterPack(snapshot)
    const decoded = decodeCharacterPack(snapshot)
    const buffers = new Set<ArrayBufferLike>()
    for (const variant of ['chibi', 'classic'] as const) {
      expect(Object.keys(decoded.motion![variant]!)).toEqual(carryActions)
      for (const action of carryActions) {
        const item = decoded.motion![variant]![action]!
        const view = borrowed.motion![variant]![action]!
        expect(item.palette[0]).toBe(data.motion![variant]![action]!.palette[0])
        for (const key of ['palette', 'indices'] as const) {
          expect(view[key].buffer).toBe(snapshot.buffer)
          expect(item[key].buffer).not.toBe(snapshot.buffer)
          buffers.add(item[key].buffer)
        }
      }
    }
    expect(buffers.size).toBe(44)
    borrowed.motion!.classic!.tug!.indices[0] = 4
    expect(decoded.motion!.classic!.tug!.indices[0]).toBe(255)
    expect(Buffer.from(encodeCharacterPack(decoded)).equals(Buffer.from(bytes))).toBe(true)
  })

  it('rejects mismatched schema and capability declarations on both sides of the wire', () => {
    const data = carrying()
    const invalid = (code: string) => {
      reject(() => encodeCharacterPack(data), code)
      reject(() => decodeCharacterPack(carryBinary(data)), code)
    }
    data.manifest.schema.minor = 1
    invalid('SCHEMA')
    data.manifest.schema.minor = 2
    data.manifest.optional.pop()
    invalid('CAPABILITY')
    data.manifest.optional.push('carry.v1')
    data.manifest.required.pop()
    invalid('CAPABILITY')
    data.manifest.optional.push('motion.v1')
    expect(encodeCharacterPack(data)[7]).toBe(3)
    delete data.motion!.chibi!.lift
    invalid('CAPABILITY')
    // Valid v2 and v1 layouts cannot advertise carry without any carry slots.
    reject(() => decodeCharacterPack(binary(data)), 'CAPABILITY')
    delete data.motion
    data.manifest.optional.pop()
    reject(() => encodeCharacterPack(data), 'CAPABILITY')
    reject(() => themeFromManifest(data.manifest), 'CAPABILITY')
    const empty = binary(data)
    const still = Buffer.concat([empty.subarray(0, 32), empty.subarray(140)])
    still[7] = 1
    reject(() => decodeCharacterPack(checksum(still)), 'CAPABILITY')
  })

  it('rejects disguised headers even after recomputing the checksum', () => {
    const old = binary(sample())
    old[7] = 3
    const disguised = carryBinary(carrying())
    disguised[7] = 2
    const bytes = carryBinary(carrying())
    const tampered = Buffer.from(bytes)
    tampered[91] = 7
    for (const read of [decodeCharacterPack, readOwnedCharacterPack]) {
      reject(() => read(new Uint8Array(checksum(old))), 'DIMENSIONS')
      reject(() => read(new Uint8Array(checksum(disguised))), 'LENGTH')
      reject(() => read(new Uint8Array(bytes.subarray(0, 163))), 'LENGTH')
      reject(() => read(new Uint8Array(bytes.subarray(0, -1))), 'LENGTH')
      reject(() => read(new Uint8Array(tampered)), 'CHECKSUM')
      reject(() => read(new Uint8Array(checksum(Buffer.concat([bytes, Buffer.alloc(1)])))), 'LENGTH')
    }
  })

  it('requires an idle track and validates carry pixels, frame grid and timing like all other actions', () => {
    const data = carrying()
    const invalid = (code: string) => {
      reject(() => encodeCharacterPack(data), code)
      reject(() => decodeCharacterPack(carryBinary(data)), code)
    }
    data.motion = { classic: { tug: clip() } }
    invalid('MOTION_IDLE')
    const track = data.motion.classic!
    track.idle = clip()
    track.tug = clip(33)
    invalid('DIMENSIONS')
    track.tug = clip(32, 32, 49, 6)
    invalid('MOTION_TIMING')
    track.tug = clip()
    track.tug.palette[4] = 1
    invalid('MOTION_PALETTE')
    track.tug = clip()
    track.tug.indices.fill(255, 1024)
    invalid('TRANSPARENT')
    track.tug = clip()
    Object.assign(track.tug, { x: 32, y: 24 })
    reject(() => encodeCharacterPack(data), 'FIELDS')
    const getter = vi.fn()
    Object.defineProperty(track, 'tug', { get: getter, enumerable: true })
    reject(() => encodeCharacterPack(data), 'FIELDS')
    expect(getter).not.toHaveBeenCalled()
  })

  it('charges the two extra clips and their header against the same 16 MiB budget', () => {
    const data = carrying()
    const huge = clip(256, 256, 64, 8)
    data.motion = { chibi: { idle: huge, peek: huge, lift: huge, tug: clip(256, 256, 63, 8) } }
    const length = 164 + Buffer.byteLength(JSON.stringify(data.manifest)) + 8 + 1024 * 4 + 256 * 256 * 255
    const full = carryBinary(data, MAX_PACK_BYTES - length)
    expect(full.length).toBe(MAX_PACK_BYTES)
    expect(decodeCharacterPack(full).motion!.chibi!.tug!.frames).toBe(63)
    data.motion.chibi!.tug = huge
    reject(() => encodeCharacterPack(data), 'SIZE')
    full[92 + 4] = 64
    reject(() => decodeCharacterPack(full), 'SIZE')
  })

  it('upgrades a stored v2 pack, maps its theme and skin, then restores the untouched v2 bytes', async () => {
    const library = createCharacterCollection({ storage: 'memory' })
    try {
      const old = encodeCharacterPack(sample())
      const first = await library.install(old, { apply: true, expectedCurrent: null })
      const malformed = carrying()
      malformed.manifest.optional.pop()
      await expect(library.install(carryBinary(malformed), { apply: true })).rejects.toMatchObject({
        code: 'CAPABILITY',
      })
      expect((await library.current()).companion!.fingerprint).toBe(first.fingerprint)
      const data = carrying()
      data.motion!.classic = { idle: clip(), tug: clip() }
      const bytes = encodeCharacterPack(data)
      const preview = await library.inspect(bytes)
      const upgrade = await library.install(bytes, {
        expectedCurrent: first.fingerprint,
        expectedFingerprint: preview.fingerprint,
      })
      expect(upgrade.canRollback).toBe(true)
      expect(upgrade.warnings).toEqual(['trim.future.v4'])
      const current = await library.current()
      const content = current.companion!.content
      expect(themeFromManifest(current.manifest!)).toEqual(toCharacterTheme(content))
      const skin = toCharacterSkin(content, 'en-US')!
      expect(skin.name).toBe('Paper')
      expect(skin.motion!.chibi!.lift!.fps).toBe(6)
      expect(skin.motion!.classic!.tug!.fps).toBe(6)
      skin.motion!.classic!.tug!.indices[0] = 3
      preview.content.motion!.chibi!.lift!.indices[0] = 2
      const fresh = (await library.get(first.key))!
      expect(fresh.bytes).toEqual(bytes)
      expect(fresh.content.motion!.classic!.tug!.indices[0]).toBe(255)
      expect(fresh.content.motion!.chibi!.lift!.indices[0]).toBe(255)
      const restored = await library.rollback(first.key, upgrade.fingerprint)
      expect(restored.fingerprint).toBe(first.fingerprint)
      const resolved = await library.resolve()
      expect(resolved.companion!.bytes).toEqual(old)
      expect(toCharacterSkin(resolved.companion!.content)!.motion!.chibi!.lift).toBeUndefined()
    } finally {
      library.close()
    }
  })
})

function repertoire() {
  const data = sample()
  data.manifest.schema.minor = 3
  data.manifest.version = '1.2.0'
  data.manifest.required.push('repertoire.v1')
  data.motion!.chibi!.typing = clip(32, 32, 3, 8)
  return data
}
const extendedBinary = (source: CharacterContent, pad = 0) => binary(source, pad, 4)
const sha = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')

describe('container 4 · a fixed extension following both original carry tracks', () => {
  it('retains pre-extension digests and ignores an unknown optional marker on v1–3', () => {
    // Captured with the pre-v4 encoder, including the optional marker.
    const before = [
      [
        '7739169c3828082c108d2b4ace9e1ce004156ce0d168448778ae109983a33c10',
        '027575e12d2813cab151bc748eee266bcc93e4c823b1eb673c59dcac1f7c72e6',
      ],
      [
        '8e55bca026f93ef8c3f0adc2d52ea060ce48f40dddbae218439ca1abc075f35a',
        '5af3cf81467d56463b313d8841e7c1d7ee4ce87f2eb4a0b479268aad28cd3edf',
      ],
      [
        '92fc847b171b9c7113a6b8d32adedc38f422cfcf6f96bbddaa6d3663efb410e9',
        'a34faa0c9a27b7f561c2d1a7942ad41a5e42144d949a750396941d8136fc8ed3',
      ],
    ]
    for (const [i, data] of [sample(), sample(), carrying()].entries()) {
      if (!i) {
        delete data.motion
        data.manifest.required = ['palette.v1']
      }
      expect(sha(encodeCharacterPack(data))).toBe(before[i][0])
      data.manifest.optional.push('repertoire.v1')
      const bytes = encodeCharacterPack(data)
      expect(bytes[7]).toBe(i + 1)
      expect(sha(bytes)).toBe(before[i][1])
      const decoded = decodeCharacterPack(bytes)
      expect(decoded.warnings).toEqual(['trim.future.v4', 'repertoire.v1'])
      expect(sha(encodeCharacterPack(decoded))).toBe(before[i][1])
      expect(themeFromManifest(decoded.manifest)).toEqual(toCharacterTheme(decoded))
      data.manifest.optional.pop()
      data.manifest.required.push('repertoire.v1')
      reject(() => encodeCharacterPack(data), 'REQUIRED')
    }
  })

  it('encodes 24 actions per variant without requiring armor or carry', () => {
    const data = repertoire()
    const available = ['idle', 'hello', 'saved', 'invalid', 'disabled', ...extra] as const
    let n = 0
    for (const variant of ['classic', 'chibi'] as const) {
      const track: Partial<Record<MotionName, IndexedClip>> = {}
      for (const action of [...available].reverse()) {
        const c = clip(variant === 'chibi' ? 32 : 35, 60, 2 + (n % 3), 8 + (n % 8))
        c.palette[0] = ++n
        track[action] = c
      }
      data.motion![variant] = track
    }
    expect(REPERTOIRE_ACTIONS).toEqual(extra)
    expect(Object.isFrozen(REPERTOIRE_ACTIONS)).toBe(true)
    expect(REPERTOIRE_HEADER_BYTES).toBe(392)
    const wire = encodeCharacterPack(data)
    expect(wire[7]).toBe(4)
    expect(Buffer.from(wire).equals(extendedBinary(data))).toBe(true)
    expect([wire[32], wire[98], wire[164], wire[278], wire[386]]).toEqual([32, 35, 32, 35, 35])
    const decoded = decodeCharacterPack(wire)
    expect(decoded.warnings).toEqual(['trim.future.v4'])
    const owned = readOwnedCharacterPack(wire)
    for (const variant of ['chibi', 'classic'] as const) {
      expect(Object.keys(decoded.motion![variant]!)).toEqual(available)
      for (const key of available) {
        const item = decoded.motion![variant]![key]!
        expect(item.palette[0]).toBe(data.motion![variant]![key]!.palette[0])
        expect(item.indices.buffer).not.toBe(wire.buffer)
        expect(owned.motion![variant]![key]!.indices.buffer).toBe(wire.buffer)
      }
    }
    expect(toCharacterSkin(decoded)?.mecha).toBeUndefined()
    expect(toCharacterSkin(decoded)?.motion?.classic?.dance).toBe(decoded.motion!.classic!.dance)
    expect(themeFromManifest(decoded.manifest)).toEqual(toCharacterTheme(decoded))
    expect(Buffer.from(encodeCharacterPack(decoded)).equals(Buffer.from(wire))).toBe(true)
  })

  it('keeps the first 22 slots and budgets all 60 in order, including optional carry and armor', () => {
    const data = repertoire()
    data.manifest.required = ['palette.v1']
    data.manifest.optional = ['portrait.v1', 'motion.v1', 'carry.v1', 'armor.v1', 'repertoire.v1']
    data.assets.mecha = data.assets.chibi
    data.assets['mecha-chibi'] = data.assets.classic
    let n = 0
    for (const variant of ['chibi', 'classic'] as const) {
      const track: Partial<Record<MotionName, IndexedClip>> = {}
      for (const action of [...carryActions, ...extra]) {
        const c = clip(variant === 'chibi' ? 44 : 49, 50)
        c.palette[0] = ++n
        track[action] = c
      }
      data.motion![variant] = track
    }
    const encoded = encodeCharacterPack(data)
    const legacy = carryBinary(data)
    expect(encoded.subarray(32, 164)).toEqual(new Uint8Array(legacy.subarray(32, 164)))
    expect(Buffer.from(encoded).equals(extendedBinary(data))).toBe(true)
    const decoded = decodeCharacterPack(encoded)
    expect(decoded.warnings).toEqual([])
    expect(decoded.motion!.classic!.tug!.palette[0]).toBe(41)
    expect(decoded.motion!.classic!.dance!.palette[0]).toBe(60)
    expect(themeFromManifest(decoded.manifest)).toEqual(toCharacterTheme(decoded))
    expect(Buffer.from(encodeCharacterPack(decoded)).equals(Buffer.from(encoded))).toBe(true)
  })

  it('checks actual extra and carry slots, schema, and paired portrait declarations', () => {
    const invalid = (content: CharacterContent, code: string) => {
      reject(() => encodeCharacterPack(content), code)
      reject(() => decodeCharacterPack(extendedBinary(content)), code)
    }
    const data = repertoire()
    data.manifest.schema.minor = 2
    invalid(data, 'SCHEMA')
    data.manifest.schema.minor = 3
    data.manifest.required.pop()
    invalid(data, 'CAPABILITY')
    data.manifest.required.push('repertoire.v1')
    data.manifest.optional.push('carry.v1')
    invalid(data, 'CAPABILITY')
    data.manifest.optional.pop()
    data.motion!.classic = { idle: clip(), tug: clip() }
    invalid(data, 'CAPABILITY')
    data.manifest.optional.push('carry.v1')
    delete data.motion!.chibi!.typing
    reject(() => decodeCharacterPack(extendedBinary(data)), 'CAPABILITY')
    const absent = repertoire()
    absent.manifest.required.splice(1, 1)
    invalid(absent, 'CAPABILITY')
    const missing = repertoire()
    missing.manifest.optional = []
    invalid(missing, 'CAPABILITY')
    const onlyClassic = repertoire()
    onlyClassic.motion = { classic: { idle: clip(), dance: clip() } }
    expect(encodeCharacterPack(onlyClassic)[7]).toBe(4)
    expect(decodeCharacterPack(extendedBinary(onlyClassic)).motion?.classic?.dance).toBeDefined()
  })

  it('rejects hidden data, getters, cross-track dimension mistakes, missing idle and empty frames', () => {
    const data = repertoire()
    const invalid = (code: string) => {
      reject(() => encodeCharacterPack(data), code)
      for (const read of [readOwnedCharacterPack, decodeCharacterPack])
        reject(() => read(new Uint8Array(extendedBinary(data))), code)
    }
    data.motion!.classic = { dance: clip() }
    invalid('MOTION_IDLE')
    data.motion!.classic.idle = clip(33)
    invalid('DIMENSIONS')
    data.motion!.classic.dance = clip(33, 32, 49, 6)
    invalid('MOTION_TIMING')
    data.motion!.classic.dance = clip(33)
    data.motion!.classic.dance.palette[4] = 1
    invalid('MOTION_PALETTE')
    data.motion!.classic.dance = clip(33)
    data.motion!.classic.dance.indices.fill(255, 33 * 32)
    invalid('TRANSPARENT')
    data.motion!.classic.dance = clip(33)
    Object.assign(data.motion!.classic.dance, { url: 'hidden' })
    reject(() => encodeCharacterPack(data), 'FIELDS')
    data.motion!.classic.dance = clip(33)
    const getter = vi.fn()
    Object.defineProperty(data.motion!.classic, 'tea', { get: getter, enumerable: true })
    reject(() => encodeCharacterPack(data), 'FIELDS')
    expect(getter).not.toHaveBeenCalled()
  })

  it('checks the complete expanded header, payload, truncation and the unchanged 16 MiB limit', () => {
    const data = repertoire()
    const full = extendedBinary(data)
    const corrupt = Buffer.from(full)
    corrupt[169] = 9
    reject(() => decodeCharacterPack(corrupt), 'CHECKSUM')
    const cut = full.subarray(0, 391)
    reject(() => decodeCharacterPack(cut), 'LENGTH')
    reject(() => decodeCharacterPack(full.subarray(0, -1)), 'LENGTH')
    reject(() => decodeCharacterPack(checksum(Buffer.concat([full, Buffer.of(0)]))), 'LENGTH')
    const huge = clip(256, 256, 64, 8)
    data.motion = { chibi: { idle: huge, hello: huge, typing: huge, dance: clip(256, 256, 63, 8) } }
    const total = 392 + Buffer.byteLength(JSON.stringify(data.manifest)) + 8 + 1024 * 4 + 256 * 256 * 255
    const exact = extendedBinary(data, MAX_PACK_BYTES - total)
    expect(exact.length).toBe(MAX_PACK_BYTES)
    expect(decodeCharacterPack(exact).motion!.chibi!.dance!.frames).toBe(63)
    exact[164 + 18 * 6 + 4] = 64
    reject(() => decodeCharacterPack(exact), 'SIZE')
    data.motion.chibi!.dance = huge
    reject(() => encodeCharacterPack(data), 'SIZE')
  })

  it('does not accept a disguised old table or hide a v4 extension behind a carry header', () => {
    // Recompute the transport checksum so these checks exercise the layout.
    for (const file of [binary(sample()), carryBinary(carrying())]) {
      file[7] = 4
      reject(() => decodeCharacterPack(checksum(file)), 'DIMENSIONS')
    }
    const data = repertoire()
    data.motion!.classic = { idle: clip(), lift: clip() }
    data.manifest.optional.push('carry.v1')
    const disguised = extendedBinary(data)
    disguised[7] = 3
    reject(() => decodeCharacterPack(checksum(disguised)), 'LENGTH')
    const missing = repertoire()
    missing.manifest.required[2] = 'repertoire.v2'
    reject(() => decodeCharacterPack(extendedBinary(missing)), 'REQUIRED')
  })

  it('does not replace an installed look on unknown formats, invalid upgrades or revocation', async () => {
    const bytes = extendedBinary(repertoire())
    const old = carryBinary(carrying())
    const blocked = createCharacterCollection({ revokedFingerprints: [sha(bytes)] })
    const active = createCharacterCollection()
    try {
      const saved = await blocked.install(old, { apply: true })
      await expect(blocked.install(bytes, { apply: true })).rejects.toMatchObject({ code: 'REVOKED' })
      expect((await blocked.current()).companion?.fingerprint).toBe(saved.fingerprint)
      const first = await active.install(old, { apply: true })
      const future = Buffer.from(bytes)
      future[7] = 6
      await expect(active.install(checksum(future), { apply: true })).rejects.toMatchObject({
        code: 'MAGIC',
      })
      const invalid = Buffer.from(bytes)
      invalid[invalid.length - 1] ^= 1
      await expect(active.install(invalid, { apply: true })).rejects.toMatchObject({ code: 'CHECKSUM' })
      expect((await active.current()).companion?.fingerprint).toBe(first.fingerprint)
      await active.select({ theme: first.key, companion: 'off' })
      const upgrade = await active.install(bytes, {
        apply: true,
        expectedCurrent: first.fingerprint,
        expectedFingerprint: sha(bytes),
      })
      expect((await active.current()).companion).toBeUndefined()
      const restored = await active.rollback(first.key, upgrade.fingerprint, upgrade.previousFingerprint)
      expect(restored.fingerprint).toEqual(first.fingerprint)
      expect(Buffer.from((await active.get(first.key))!.bytes).equals(old)).toBe(true)
    } finally {
      blocked.close()
      active.close()
    }
  })
})

function ambient() {
  const data = sample()
  data.manifest.schema.minor = 4
  data.manifest.version = '1.3.0'
  data.manifest.required.push('ambient.v1')
  data.motion!.chibi!.password = clip(32, 32, 4, 8)
  return data
}
const ambientBinary = (source: CharacterContent, pad = 0) => binary(source, pad, 5)

describe('container 5 · idle variations and host reactions', () => {
  it('preserves all four prior formats and their warnings about unknown optional ambient markers', () => {
    // These digests were generated with the unmodified v4 release.
    const optional = [
      'ff6b04c1f2e85210585c53ed3344d6ab25c6e2c501b18be3debcc47191c34991',
      '32feda3f2499621a759daa246d93bc55612bfe31e9dd9cd84e374354e3c30027',
      'd61a3fb1e0b7a3a6257fcd572b9cd657e4e1f6216a46a528e192ede4ca3de957',
      '904c83ad4f1a1b0c31bfa57186a268f2ff09a645c5d8c012385d2f21cd23b8a5',
    ]
    expect(sha(encodeCharacterPack(repertoire()))).toBe(
      '9e413ad374a942214ad4e66acf485dc4522046bcdb2acdfe7aafbc2cbdc6e23d',
    )
    for (const [i, data] of [sample(), sample(), carrying(), repertoire()].entries()) {
      if (i === 0) {
        delete data.motion
        data.manifest.required = ['palette.v1']
      }
      data.manifest.optional.push('ambient.v1')
      const bytes = encodeCharacterPack(data)
      expect(bytes[7]).toBe(i + 1)
      expect(sha(bytes)).toBe(optional[i])
      const decoded = decodeCharacterPack(bytes)
      expect(decoded.warnings).toEqual(['trim.future.v4', 'ambient.v1'])
      expect(sha(encodeCharacterPack(decoded))).toBe(optional[i])
      expect(themeFromManifest(decoded.manifest)).toEqual(toCharacterTheme(decoded))
      data.manifest.optional.pop()
      data.manifest.required.push('ambient.v1')
      reject(() => encodeCharacterPack(data), 'REQUIRED')
    }
  })

  it('preserves the v4 table, then stores both daily/reaction blocks and finally both show blocks', () => {
    expect(IDLE_ACTIONS).toEqual(daily)
    expect(REACTION_ACTIONS).toEqual(reaction)
    expect(SHOW_ACTIONS).toEqual(showActions)
    expect(ROUTINE_ACTIONS).toEqual(routine)
    expect([IDLE_ACTIONS, REACTION_ACTIONS, SHOW_ACTIONS, ROUTINE_ACTIONS].every(Object.isFrozen)).toBe(
      true,
    )
    expect(AMBIENT_HEADER_BYTES).toBe(896)
    const data = ambient()
    data.manifest.optional.push('armor.v1', 'carry.v1', 'repertoire.v1')
    data.assets.mecha = data.assets.chibi
    data.assets['mecha-chibi'] = data.assets.classic
    const all = [...carryActions, ...extra, ...ambientActions, ...showActions]
    let n = 1
    for (const variant of ['classic', 'chibi'] as const) {
      const track: Partial<Record<MotionName, IndexedClip>> = {}
      for (const action of [...all].reverse()) {
        const unit = clip(variant === 'chibi' ? 44 : 51, 64, 2 + (n % 5), 6 + (n % 19))
        unit.palette[0] = n++
        track[action] = unit
      }
      data.motion![variant] = track
    }
    const bytes = encodeCharacterPack(data)
    expect(bytes[7]).toBe(5)
    expect(Buffer.from(bytes).equals(ambientBinary(data))).toBe(true)
    expect(Buffer.from(bytes.subarray(32, 392)).equals(extendedBinary(data).subarray(32, 392))).toBe(true)
    expect([392, 512, 572, 692, 746].map((k) => bytes[k])).toEqual([44, 44, 51, 51, 51])
    expect([752, 758, 764, 818, 824, 830, 836, 890].map((k) => bytes[k])).toEqual([
      44, 44, 44, 44, 51, 51, 51, 51,
    ])
    const decoded = decodeCharacterPack(bytes)
    const owned = readOwnedCharacterPack(bytes)
    for (const variant of ['chibi', 'classic'] as const) {
      expect(Object.keys(decoded.motion![variant]!)).toEqual(all)
      for (const name of all) {
        expect(decoded.motion![variant]![name]!.palette[0]).toBe(data.motion![variant]![name]!.palette[0])
        expect(owned.motion![variant]![name]!.indices.buffer).toBe(bytes.buffer)
        expect(decoded.motion![variant]![name]!.indices.buffer).not.toBe(bytes.buffer)
      }
    }
    expect(themeFromManifest(decoded.manifest)).toEqual(toCharacterTheme(decoded))
    expect(toCharacterSkin(decoded)?.motion?.classic?.password?.fps).toBe(
      data.motion!.classic!.password!.fps,
    )
    expect(sha(encodeCharacterPack(decoded))).toBe(sha(bytes))
  })

  it('allows any one v5 action on just one track without repertoire or carry', () => {
    for (const variant of ['chibi', 'classic'] as const) {
      for (const action of [...ambientActions, ...showActions]) {
        const data = ambient()
        data.motion = { [variant]: { idle: clip(), [action]: clip() } }
        const bytes = encodeCharacterPack(data)
        expect(bytes[7]).toBe(5)
        const decoded = decodeCharacterPack(bytes)
        expect(decoded).toEqual({ ...data, warnings: ['trim.future.v4'] })
        expect(Object.keys(decoded.motion!)).toEqual([variant])
        expect(Object.keys(decoded.motion![variant]!)).toEqual(['idle', action])
        expect(toCharacterSkin(decoded)?.mecha).toBeUndefined()
      }
    }
    const data = ambient()
    data.manifest.required.pop()
    data.manifest.optional.push('ambient.v1')
    expect(encodeCharacterPack(data)[7]).toBe(5)
    expect(encodeCharacterPack(data)).toEqual(new Uint8Array(ambientBinary(data)))
  })

  it('keeps routine segments independent and forbids a file-supplied sequence or long clip', () => {
    const data = ambient()
    const track: Partial<Record<MotionName, IndexedClip>> = { idle: clip() }
    for (const key of routine) track[key] = clip(32, 32, 18, 6)
    data.motion = { classic: track }
    const bytes = encodeCharacterPack(data)
    const restored = decodeCharacterPack(bytes)
    const clips = restored.motion!.classic!
    expect(Object.keys(clips)).toEqual(['idle', ...routine])
    expect(routine.reduce((n, key) => n + clips[key]!.frames / clips[key]!.fps, 0)).toBe(30)
    expect(toCharacterSkin(restored)?.motion?.classic?.routine10).toBe(clips.routine10)
    expect(Buffer.from(bytes).equals(ambientBinary(data))).toBe(true)
    track.routine10 = clip(32, 32, 49, 6)
    reject(() => encodeCharacterPack(data), 'MOTION_TIMING')
    reject(() => decodeCharacterPack(ambientBinary(data)), 'MOTION_TIMING')
    track.routine10 = clip()
    for (const key of ['routine', 'routine00', 'routine11', 'routine1', 'sequence', 'onFinish']) {
      data.motion = { classic: { ...track, [key]: clip() } }
      reject(() => encodeCharacterPack(data), 'FIELDS')
    }
    data.motion = { classic: track }
    Object.assign(data.manifest, { order: ['routine02', 'routine01'] })
    reject(() => encodeCharacterPack(data), 'FIELDS')
    reject(() => decodeCharacterPack(ambientBinary(data)), 'FIELDS')
  })

  it('binds ambient, repertoire and carry separately to actual motion slots', () => {
    const invalid = (data: CharacterContent, code: string) => {
      reject(() => encodeCharacterPack(data), code)
      reject(() => decodeCharacterPack(ambientBinary(data)), code)
    }
    const data = ambient()
    data.manifest.schema.minor = 3
    invalid(data, 'SCHEMA')
    data.manifest.schema.minor = 4
    data.manifest.required.pop()
    invalid(data, 'CAPABILITY')
    data.manifest.required.push('ambient.v1')
    data.manifest.optional.push('repertoire.v1')
    invalid(data, 'CAPABILITY')
    data.motion!.chibi!.dance = clip()
    expect(encodeCharacterPack(data)[7]).toBe(5)
    data.manifest.optional.pop()
    invalid(data, 'CAPABILITY')
    delete data.motion!.chibi!.dance
    data.manifest.optional.push('carry.v1')
    invalid(data, 'CAPABILITY')
    data.motion!.chibi!.tug = clip()
    expect(encodeCharacterPack(data)[7]).toBe(5)
    data.manifest.optional.pop()
    invalid(data, 'CAPABILITY')
    delete data.motion!.chibi!.tug
    data.manifest.required.splice(1, 1)
    invalid(data, 'CAPABILITY')
    reject(() => decodeCharacterPack(ambientBinary(repertoire())), 'CAPABILITY')
    const disguised = extendedBinary(repertoire())
    disguised[7] = 5
    reject(() => decodeCharacterPack(checksum(disguised)), 'DIMENSIONS')
  })

  it('rejects undeclared input data, invalid grids, hidden pixels and truncated v5 tables', () => {
    const data = ambient()
    const invalid = (code: string) => {
      reject(() => encodeCharacterPack(data), code)
      const bytes = new Uint8Array(ambientBinary(data))
      for (const read of [decodeCharacterPack, readOwnedCharacterPack]) reject(() => read(bytes), code)
    }
    data.motion!.classic = { error: clip() }
    invalid('MOTION_IDLE')
    data.motion!.classic.idle = clip(36)
    invalid('DIMENSIONS')
    data.motion!.classic.error = clip(36, 32, 49, 6)
    invalid('MOTION_TIMING')
    data.motion!.classic.error = clip(36)
    data.motion!.classic.error.palette[4] = 1
    invalid('MOTION_PALETTE')
    data.motion!.classic.error = clip(36)
    data.motion!.classic.error.indices.fill(255, 36 * 32)
    invalid('TRANSPARENT')
    const unsafe = ambient()
    Object.assign(unsafe.motion!.chibi!.password!, { selector: 'input', value: 'not-allowed' })
    reject(() => encodeCharacterPack(unsafe), 'FIELDS')
    const getter = vi.fn()
    Object.defineProperty(unsafe.motion!.chibi!, 'password', { get: getter, enumerable: true })
    reject(() => encodeCharacterPack(unsafe), 'FIELDS')
    expect(getter).not.toHaveBeenCalled()
    const correct = ambientBinary(ambient())
    reject(() => decodeCharacterPack(correct.subarray(0, 895)), 'LENGTH')
    const shortened = Buffer.concat([correct.subarray(0, 752), correct.subarray(896)])
    reject(() => decodeCharacterPack(checksum(shortened)), 'DIMENSIONS')
    reject(() => decodeCharacterPack(correct.subarray(0, -1)), 'LENGTH')
    reject(() => decodeCharacterPack(checksum(Buffer.concat([correct, Buffer.of(0)]))), 'LENGTH')
    correct[517] ^= 1
    reject(() => decodeCharacterPack(correct), 'CHECKSUM')
  })

  it('retains the full 16 MiB ceiling for both motion and total payload', () => {
    const data = ambient()
    const large = clip(256, 256, 64, 8)
    data.motion = {
      classic: { idle: large, ribbon: large, password: large, routine10: clip(256, 256, 63, 8) },
    }
    const size = 896 + Buffer.byteLength(JSON.stringify(data.manifest)) + 8 + 4 * 1024 + 256 * 256 * 255
    const full = ambientBinary(data, MAX_PACK_BYTES - size)
    expect(full.length).toBe(MAX_PACK_BYTES)
    expect(decodeCharacterPack(full).motion!.classic!.routine10!.frames).toBe(63)
    reject(() => decodeCharacterPack(new Uint8Array(MAX_PACK_BYTES + 1)), 'SIZE')
    full[890 + 4] = 64
    reject(() => decodeCharacterPack(full), 'SIZE')
    data.motion.classic!.routine10 = large
    reject(() => encodeCharacterPack(data), 'SIZE')
  })

  it('can refuse, revoke and roll back an ambient upgrade without changing opt-out', async () => {
    const old = extendedBinary(repertoire())
    const bytes = ambientBinary(ambient())
    const blocked = createCharacterCollection({ revokedFingerprints: [sha(bytes)] })
    const library = createCharacterCollection()
    try {
      const first = await blocked.install(old, { apply: true })
      await expect(blocked.install(bytes, { apply: true })).rejects.toMatchObject({ code: 'REVOKED' })
      expect((await blocked.current()).companion!.fingerprint).toBe(first.fingerprint)
      await library.install(old, { apply: true })
      await library.select({ theme: first.key, companion: 'off' })
      const bad = Buffer.from(bytes)
      bad[bad.length - 1] ^= 1
      await expect(library.install(bad, { apply: true })).rejects.toMatchObject({ code: 'CHECKSUM' })
      const upgrade = await library.install(bytes, {
        apply: true,
        expectedCurrent: first.fingerprint,
        expectedFingerprint: sha(bytes),
      })
      expect((await library.current()).companion).toBeUndefined()
      const view = await library.get(first.key)
      expect(view?.content.motion?.chibi?.password?.frames).toBe(4)
      await library.rollback(first.key, upgrade.fingerprint, upgrade.previousFingerprint)
      expect(Buffer.from((await library.get(first.key))!.bytes).equals(old)).toBe(true)
      expect((await library.current()).selection.companion).toBe('off')
    } finally {
      blocked.close()
      library.close()
    }
  })
})
