import { array, record, requirePack } from './guards'
import { checkManifest } from './manifest'
import { readJSON } from './json'
import {
  carryTableSize,
  ambientTableSize,
  motionFeatures,
  inspectMotion,
  motionTableSize,
  repertoireTableSize,
  prepareMotion,
  readMotion,
  writeMotion,
} from './motion'
import {
  CharacterPackError,
  MAX_PACK_BYTES,
  type CharacterContent,
  type PixelAsset,
  type PixelSlot,
} from './types'

// All integers little-endian. 0 magic, 7 container version, 8 u32 JSON size,
// 12 u32 CRC, 16 four u16/u16 static width-height pairs. Container 2 adds
// an 18-slot motion table at byte 32. Container 3 uses 22 slots at the
// same position. Container 4 retains those 22 and appends 38 more.
// Container 5 appends two 30-slot tracks, then two 12-slot tracks.
// Then JSON, static RGBA and indexed
// clips follow consecutively. Older readers reject the new version byte.
const magic = [65, 85, 82, 80, 65, 67, 75]
const slots = ['chibi', 'classic', 'mecha', 'mecha-chibi'] as const
const staticHeader = 32
const motionHeader = staticHeader + motionTableSize
const carryHeader = staticHeader + carryTableSize
const repertoireHeader = staticHeader + repertoireTableSize
const ambientHeader = staticHeader + ambientTableSize
const headerSizes = [0, staticHeader, motionHeader, carryHeader, repertoireHeader, ambientHeader] as const
export {
  motionHeader as MOTION_HEADER_BYTES,
  carryHeader as CARRY_HEADER_BYTES,
  repertoireHeader as REPERTOIRE_HEADER_BYTES,
  ambientHeader as AMBIENT_HEADER_BYTES,
}
const maxManifestBytes = 64 * 1024
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0)
  return n
})
// Slicing-by-8 keeps a near-limit portrait pack from spending tens of
// milliseconds on a byte-at-a-time checksum. The tables occupy 8 KiB total.
const tables = [crcTable]
for (let i = 1; i < 8; i++) tables.push(tables[i - 1].map((n) => (n >>> 8) ^ crcTable[n & 255]))

// IEEE CRC32 covers header and payload, skipping only the checksum field.
// It detects damaged bytes. Neither this nor a digest authenticates authors.
function checksum(bytes: Uint8Array, view: DataView) {
  const [t0, t1, t2, t3, t4, t5, t6, t7] = tables
  let crc = 0xffffffff
  for (let i = 0; i < 12; i++) crc = (crc >>> 8) ^ t0[(crc ^ bytes[i]) & 255]
  let i = 16
  for (; i + 8 <= bytes.length; i += 8) {
    crc ^= view.getUint32(i, true)
    crc =
      t7[crc & 255] ^
      t6[(crc >>> 8) & 255] ^
      t5[(crc >>> 16) & 255] ^
      t4[crc >>> 24] ^
      t3[bytes[i + 4]] ^
      t2[bytes[i + 5]] ^
      t1[bytes[i + 6]] ^
      t0[bytes[i + 7]]
  }
  for (; i < bytes.length; i++) crc = (crc >>> 8) ^ t0[(crc ^ bytes[i]) & 255]
  return (crc ^ 0xffffffff) >>> 0
}

function checkSize(value: unknown): asserts value is Uint8Array {
  requirePack(
    value instanceof Uint8Array && value.byteLength <= MAX_PACK_BYTES,
    'SIZE',
    'file',
    'Expected up to 16 MiB of bytes',
  )
}

function dimensions(width: unknown, height: unknown, slot: PixelSlot) {
  function valid(n: unknown): n is number {
    return typeof n === 'number' && Number.isSafeInteger(n) && n >= 1 && n <= 1024
  }
  requirePack(
    valid(width) && valid(height),
    'DIMENSIONS',
    'assets.' + slot,
    'Expected 1 to 1024 pixels per side',
  )
  return { width, height, size: width * height * 4 }
}

function visible(pixels: Uint8Array, slot: PixelSlot) {
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) return
  throw new CharacterPackError(
    'TRANSPARENT',
    'assets.' + slot,
    'An entirely transparent portrait is not supported',
  )
}

function manifestLength(length: number) {
  requirePack(
    length > 0 && length <= maxManifestBytes,
    'SIZE',
    'manifest',
    'Expected a manifest of at most 64 KiB',
  )
}

export function encodeCharacterPack(content: CharacterContent) {
  const input = record(content, ['manifest', 'assets', 'motion', 'warnings'], 'content', true)
  const assets = record(input.assets, slots, 'assets', true)
  const present = slots.filter((key) => Object.hasOwn(assets, key))
  const slotSet = new Set(present)
  const features = motionFeatures(input.motion)
  const version = !features.motion
    ? 1
    : features.ambient
      ? 5
      : features.repertoire
        ? 4
        : features.carry
          ? 3
          : 2
  const parsed = checkManifest(input.manifest, slotSet, features)
  const motion = version === 1 ? undefined : prepareMotion(input.motion, slotSet, version)
  const headerSize = headerSizes[version]
  // Decoded results can be passed back in directly. Diagnostics never enter
  // the payload, even on a round trip.
  if (Object.hasOwn(input, 'warnings')) {
    const previous = array(input.warnings, 16, 'warnings')
    requirePack(
      previous.length === parsed.warnings.length && previous.every((v, i) => v === parsed.warnings[i]),
      'FIELDS',
      'warnings',
      'Unexpected diagnostic data',
    )
  }
  const json = new TextEncoder().encode(JSON.stringify(parsed.manifest))
  manifestLength(json.length)
  let length = headerSize + json.length + (motion?.size ?? 0)
  const images = new Map<PixelSlot, PixelAsset>()
  for (const key of present) {
    const asset = record(assets[key], ['width', 'height', 'pixels'], 'assets.' + key)
    const { width, height, size } = dimensions(asset.width, asset.height, key)
    const pixels = asset.pixels
    requirePack(
      pixels instanceof Uint8Array && pixels.byteLength === size,
      'PIXELS',
      'assets.' + key,
      'Invalid RGBA byte count',
    )
    length += size
    images.set(key, { width, height, pixels })
  }
  requirePack(length <= MAX_PACK_BYTES, 'SIZE', 'file', 'Pack exceeds 16 MiB')
  const output = new Uint8Array(length)
  const view = new DataView(output.buffer)
  output.set(magic)
  output[7] = version
  view.setUint32(8, json.length, true)
  output.set(json, headerSize)
  let offset = headerSize + json.length
  for (const [i, key] of slots.entries()) {
    const asset = images.get(key)
    if (!asset) continue
    view.setUint16(16 + i * 4, asset.width, true)
    view.setUint16(18 + i * 4, asset.height, true)
    output.set(asset.pixels, offset)
    const end = offset + asset.width * asset.height * 4
    visible(output.subarray(offset, end), key)
    offset = end
  }
  if (motion)
    writeMotion(
      motion,
      new DataView(output.buffer, staticHeader, headerSize - staticHeader),
      output.subarray(offset),
    )
  view.setUint32(12, checksum(output, view), true)
  return output
}

export function decodeCharacterPack(data: Uint8Array): CharacterContent & { warnings: string[] } {
  return readPack(data, 'copy')
}

/** @internal Only for a collection-owned private snapshot. Each binary view
 * retains and can access the entire file. Never lend a storage buffer here. */
export function readOwnedCharacterPack(bytes: Uint8Array): CharacterContent & { warnings: string[] } {
  return readPack(bytes, 'view')
}

function readPack(data: Uint8Array, storage: 'copy' | 'view') {
  checkSize(data)
  requirePack(data.byteLength >= staticHeader, 'LENGTH', 'file', 'Header is truncated')
  // No shared mutable memory may race validation. View just the supplied range,
  // including for pooled Node Buffers with an offset into a larger slab.
  requirePack(data.buffer instanceof ArrayBuffer, 'SIZE', 'file', 'An unshared byte buffer is required')
  // A view into a pooled Buffer could expose unrelated bytes through .buffer.
  requirePack(
    storage === 'copy' || (data.byteOffset === 0 && data.byteLength === data.buffer.byteLength),
    'SIZE',
    'file',
    'Expected a standalone snapshot buffer',
  )
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const version = bytes[7]
  requirePack(
    magic.every((b, i) => b === bytes[i]) && version >= 1 && version < headerSizes.length,
    'MAGIC',
    'file',
    'Unknown container or version',
  )
  const animated = version !== 1
  const headerSize = headerSizes[version]
  requirePack(bytes.length >= headerSize, 'LENGTH', 'file', 'Motion header is truncated')
  const jsonLength = view.getUint32(8, true)
  manifestLength(jsonLength)
  const start = headerSize + jsonLength
  let end = start
  const present = new Map<PixelSlot, ReturnType<typeof dimensions>>()
  for (const [i, key] of slots.entries()) {
    const width = view.getUint16(16 + i * 4, true),
      height = view.getUint16(18 + i * 4, true)
    if (width === 0 && height === 0) continue
    const info = dimensions(width, height, key)
    end += info.size
    present.set(key, info)
  }
  const slotSet = new Set(present.keys())
  const plan = animated
    ? inspectMotion(
        new DataView(bytes.buffer, bytes.byteOffset + staticHeader, headerSize - staticHeader),
        slotSet,
      )
    : undefined
  end += plan?.size ?? 0
  requirePack(end <= MAX_PACK_BYTES, 'SIZE', 'file', 'Declared resources exceed 16 MiB')
  requirePack(end === bytes.length, 'LENGTH', 'file', 'Unexpected length or trailing data')
  requirePack(
    view.getUint32(12, true) === checksum(bytes, view),
    'CHECKSUM',
    'file',
    'The pack checksum does not match',
  )
  const { manifest, warnings } = checkManifest(readJSON(bytes.subarray(headerSize, start)), slotSet, {
    motion: animated,
    carry: plan?.carry ?? false,
    repertoire: plan?.repertoire ?? false,
    ambient: version === 5,
  })
  // All validation is identical. Only the ownership of the final ranges
  // differs, after verifying the static images and every frame.
  let offset = start
  for (const [key, info] of present) {
    visible(bytes.subarray(offset, offset + info.size), key)
    offset += info.size
  }
  const motion = plan ? readMotion(plan, bytes.subarray(offset), storage) : undefined
  const assets: CharacterContent['assets'] = {}
  offset = start
  for (const [key, { width, height, size }] of present) {
    const pixels =
      storage === 'copy' ? bytes.slice(offset, offset + size) : bytes.subarray(offset, offset + size)
    assets[key] = { width, height, pixels }
    offset += size
  }
  return motion ? { manifest, assets, motion, warnings } : { manifest, assets, warnings }
}

/** Byte identity for pinning versions. Always verify the expected digest
 * through a separately trusted source before relying on it for provenance. */
export async function fingerprintCharacterPack(bytes: Uint8Array): Promise<string> {
  checkSize(bytes)
  try {
    // Web Crypto snapshots a BufferSource on entry. Pass the exact range of
    // an ordinary buffer, reserving the fallback copy for non-standard inputs.
    const buffer = bytes.buffer
    const input =
      buffer instanceof ArrayBuffer && !('resizable' in buffer && buffer.resizable)
        ? new Uint8Array(buffer, bytes.byteOffset, bytes.byteLength)
        : new Uint8Array(bytes)
    const digest = await globalThis.crypto.subtle.digest('SHA-256', input)
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  } catch {
    throw new CharacterPackError('CRYPTO', 'file', 'SHA-256 requires a platform with Web Crypto')
  }
}
