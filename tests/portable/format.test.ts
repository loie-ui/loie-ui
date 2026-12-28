// @vitest-environment node
import { createHash } from 'node:crypto'
import { crc32 } from 'node:zlib'
import { describe, expect, it, vi } from 'vitest'
import {
  CharacterPackError,
  decodeCharacterPack,
  encodeCharacterPack,
  fingerprintCharacterPack,
  MAX_PACK_BYTES,
  type CharacterContent,
  type CharacterManifest,
  type ColorPalette,
  type PixelAsset,
} from '../../packages/characters/src/index'
import { builtinThemeNames, themes } from '../../packages/themes/src/index'
import * as publicAPI from '../../packages/characters/src/index'
import { readOwnedCharacterPack } from '../../packages/characters/src/wire'

const background = ['bg', 'surface', 'soft'] as const
const text = ['text', 'muted', 'success', 'danger', 'focus'] as const
function colors(mode: 'light' | 'dark'): ColorPalette {
  const paper = mode === 'light' ? '#FFFFFF' : '#000000'
  const ink = mode === 'light' ? '#000000' : '#FFFFFF'
  return {
    bg: paper,
    surface: paper,
    soft: paper,
    primary: ink,
    'on-primary': paper,
    text: ink,
    muted: ink,
    success: ink,
    danger: ink,
    focus: ink,
    line: '#555555',
    accent: '#993030',
    gold: '#F8B212',
  }
}

function sample(): CharacterContent {
  return {
    manifest: {
      id: 'paper-wing',
      format: 'aurelia.character',
      schema: { major: 1, minor: 0 },
      publisher: 'test-studio',
      version: '0.1.0',
      name: ['纸翼', 'Paper Wing'],
      author: 'Aurelia Kit',
      license: 'private-preview',
      required: ['palette.v1'],
      optional: [],
      appearance: { light: colors('light'), dark: colors('dark'), radiusPx: 12, motif: 'wing' },
    },
    assets: {},
  }
}
function pixel(value: number): PixelAsset {
  return { height: 1, width: 1, pixels: Uint8Array.of(value, 0, 1, 255) }
}
function illustrated(): CharacterContent {
  const data = sample()
  data.manifest.optional = ['portrait.v1', 'armor.v1']
  data.assets = { mecha: pixel(3), classic: pixel(2), 'mecha-chibi': pixel(4), chibi: pixel(1) }
  return data
}

const encode = (value: unknown) => encodeCharacterPack(value as CharacterContent)
function rejects(run: () => unknown, code: string, field?: string) {
  try {
    run()
  } catch (e) {
    expect(e).toBeInstanceOf(CharacterPackError)
    expect(e).toMatchObject(field ? { code, field } : { code })
    return
  }
  throw new Error('Missing rejection for ' + code)
}

// Independent wire fixture. Node's native CRC provides an interoperability
// oracle. Semantic bad-input tests must pass the transport check first.
function checksum(file: Buffer) {
  file.writeUInt32LE(crc32(file.subarray(16), crc32(file.subarray(0, 12))), 12)
  return file
}

function wire(body: string | Uint8Array, dim: number[] = [], size = 0) {
  const bytes = typeof body === 'string' ? Buffer.from(body) : body
  const file = Buffer.alloc(32 + bytes.length + size, 0)
  file.write('AURPACK')
  file[7] = 1
  file.writeUInt32LE(bytes.length, 8)
  dim.forEach((value, i) => file.writeUInt16LE(value, 16 + 2 * i))
  file.set(bytes, 32)
  file.fill(255, 32 + bytes.length)
  return checksum(file)
}
const json = () => JSON.stringify(sample().manifest)

describe('v1 portable character bytes', () => {
  it('hashes only the supplied range, before later mutations, including the shared input fallback', async () => {
    const bytes = encode(illustrated())
    const expected = createHash('sha256').update(bytes).digest('hex')
    for (const backing of [
      new ArrayBuffer(bytes.length + 12),
      new SharedArrayBuffer(bytes.length + 12),
    ]) {
      const view = new Uint8Array(backing, 6, bytes.length)
      view.set(bytes)
      const pending = fingerprintCharacterPack(view)
      view.fill(0)
      expect(await pending).toBe(expected)
    }
  })

  it('keeps the snapshot reader private and only borrows bytes from the supplied complete file', () => {
    expect(Object.hasOwn(publicAPI, 'readOwnedCharacterPack')).toBe(false)
    const plain = encode(sample())
    expect(readOwnedCharacterPack(plain)).toEqual(decodeCharacterPack(plain))
    const bytes = encode(illustrated())
    const snapshot = bytes.slice()
    const owned = readOwnedCharacterPack(snapshot)
    const detached = decodeCharacterPack(snapshot)
    expect(owned).toEqual(detached)
    expect(owned.assets.chibi!.pixels.buffer).toBe(snapshot.buffer)
    expect(owned.assets.classic!.pixels.buffer).toBe(snapshot.buffer)
    expect(detached.assets.chibi!.pixels.buffer).not.toBe(snapshot.buffer)
    owned.assets.chibi!.pixels[0] = 177
    expect(snapshot.at(-16)).toBe(177)
    expect(bytes.at(-16)).toBe(1)
    expect(owned.assets.classic!.pixels[0]).toBe(2)
    expect(detached.assets.chibi!.pixels[0]).toBe(1)
    rejects(() => readOwnedCharacterPack(snapshot), 'CHECKSUM')
    expect(readOwnedCharacterPack(bytes)).toEqual(detached)
  })

  it('never exposes neighboring bytes, pooled memory or shared storage from a borrowed snapshot', () => {
    const bytes = encode(illustrated())
    for (const n of [0, 3]) {
      const slab = new Uint8Array(bytes.length + 6)
      slab.set(bytes, n)
      const partial = slab.subarray(n, n + bytes.length)
      rejects(() => readOwnedCharacterPack(partial), 'SIZE')
      expect(decodeCharacterPack(partial).assets.chibi!.pixels.byteLength).toBe(4)
    }
    const shared = new Uint8Array(new SharedArrayBuffer(bytes.length))
    shared.set(bytes)
    rejects(() => readOwnedCharacterPack(shared), 'SIZE')
  })

  it('preserves the exact static bytes captured before the animation container was added', () => {
    expect(createHash('sha256').update(encode(sample())).digest('hex')).toBe(
      '4d0365382296745cdba62d7a69d3e3f2dc6cbd6d3a8c6e9b641812627302af08',
    )
    expect(createHash('sha256').update(encode(illustrated())).digest('hex')).toBe(
      '1874ade6bbf08dfaedcddaabbaab188d77b374b25b0ecc2572f1309e3ce687cb',
    )
  })
  it('matches native CRC32 for every trailing byte alignment', () => {
    for (let n = 0; n < 8; n++) {
      const content = sample()
      content.manifest.author += 'x'.repeat(n)
      const bytes = encodeCharacterPack(content)
      expect(Buffer.from(bytes)).toEqual(checksum(Buffer.from(bytes)))
      const input = wire(json() + ' '.repeat(n))
      expect(decodeCharacterPack(input).manifest.id).toBe('paper-wing')
    }
  })

  it('accepts an independently encoded manifest with whitespace, reordered keys and no imagery', () => {
    const content = sample()
    const bytes = wire(JSON.stringify(content.manifest, null, 2))
    expect(decodeCharacterPack(bytes)).toEqual({ ...content, warnings: [] })
    expect(encodeCharacterPack(decodeCharacterPack(bytes))).toEqual(encodeCharacterPack(content))
  })

  it('round trips stable bytes through a pooled Buffer range with independent asset storage', async () => {
    const data = illustrated()
    const bytes = encodeCharacterPack(data)
    expect(Buffer.from(bytes.subarray(0, 8))).toEqual(Buffer.from('AURPACK\u0001'))
    expect([...bytes.slice(-16)]).toEqual([1, 0, 1, 255, 2, 0, 1, 255, 3, 0, 1, 255, 4, 0, 1, 255])
    expect(Buffer.from(bytes)).toEqual(checksum(Buffer.from(bytes)))
    const file = Buffer.concat([Buffer.alloc(9), bytes, Buffer.alloc(3)]).subarray(9, -3)
    const result = decodeCharacterPack(file)
    expect(result).toEqual({ ...data, warnings: [] })
    expect(encodeCharacterPack(result)).toEqual(bytes)
    expect(await fingerprintCharacterPack(file)).toBe(createHash('sha256').update(bytes).digest('hex'))
    file.fill(0)
    data.assets.chibi!.pixels.fill(0)
    expect(result.assets.chibi!.pixels[0]).toBe(1)
    expect(result.assets.chibi!.pixels.buffer).not.toBe(result.assets.classic!.pixels.buffer)
    result.assets.mecha!.pixels.fill(0)
    expect(bytes.at(-8)).toBe(3)
  })

  it('reads newer minor versions when the structure is unchanged and warns for unknown optional names', () => {
    const content = sample()
    content.manifest.schema.minor = 12
    content.manifest.optional = ['trim.wing.v1', 'badge.v2']
    content.manifest.author = 'O’Neil'
    content.manifest.name[1] = 'Cafe\u0301'
    const input = wire(JSON.stringify(content.manifest))
    const result = decodeCharacterPack(input)
    expect(result.warnings).toEqual(['trim.wing.v1', 'badge.v2'])
    expect(result.manifest.name[1]).toBe('Café')
    expect(result.manifest.schema.minor).toBe(12)
    expect(decodeCharacterPack(encodeCharacterPack(result))).toEqual(result)
    const extra = { ...content.manifest, custom: { title: 'New field' } }
    rejects(() => decodeCharacterPack(wire(JSON.stringify(extra))), 'FIELDS', 'manifest')
  })

  it('rejects incompatible required features, undeclared slots and incomplete image sets', () => {
    const content = sample()
    const check = (patch: Partial<CharacterManifest>, code: string) =>
      rejects(() => encode({ ...content, manifest: { ...content.manifest, ...patch } }), code)
    check({ required: [] }, 'CAPABILITY')
    check({ required: ['palette.v1', 'interactive.v2'] }, 'REQUIRED')
    check({ required: ['palette.v1', 'palette.v1'] }, 'CAPABILITY')
    check({ optional: ['palette.v1'] }, 'CAPABILITY')
    check({ optional: ['new'] }, 'CAPABILITY')
    check({ optional: ['prototype.v1'] }, 'CAPABILITY')
    check({ optional: ['https://invalid.invalid'] }, 'CAPABILITY')
    check({ optional: ['portrait.v1'] }, 'SLOTS')
    check({ optional: ['armor.v1'] }, 'SLOTS')
    check({ optional: Array.from({ length: 17 }, (_, i) => 'a' + i + '.v1') }, 'ARRAY')
    const pictures = illustrated()
    pictures.manifest.optional = ['portrait.v1']
    rejects(() => encode(pictures), 'SLOTS')
    delete pictures.assets.mecha
    delete pictures.assets['mecha-chibi']
    expect(decodeCharacterPack(encode(pictures)).assets.chibi).toEqual(pixel(1))
    delete pictures.assets.chibi
    rejects(() => encode(pictures), 'SLOTS')
    rejects(() => decodeCharacterPack(wire(json(), [1, 1], 4)), 'SLOTS')
  })

  it('rejects invalid JSON, duplicate members including escapes and deep structures', () => {
    const raw = json()
    rejects(
      () => decodeCharacterPack(wire(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(raw)]))),
      'UTF8',
    )
    rejects(() => decodeCharacterPack(wire(Uint8Array.of(0xf0, 0x80, 0x80, 0x80))), 'UTF8')
    rejects(() => decodeCharacterPack(wire(raw.slice(0, -2))), 'JSON')
    rejects(
      () => decodeCharacterPack(wire(raw.replace('"id":', '"id":"first","\\u0069d":'))),
      'DUPLICATE',
    )
    rejects(() => decodeCharacterPack(wire(raw.replace('"minor":0', '"minor":0,"minor":0'))), 'DUPLICATE')
    rejects(
      () => decodeCharacterPack(wire(raw.replace('"radiusPx":12', '"radiusPx":12.000000000000000001'))),
      'JSON',
    )
    rejects(() => decodeCharacterPack(wire(raw.replace('[]', '['.repeat(9) + ']'.repeat(9)))), 'DEPTH')
    rejects(() => decodeCharacterPack(wire('[' + '0,'.repeat(512) + '0]')), 'SIZE')
    rejects(() => decodeCharacterPack(wire(raw.replace('"id"', '"__proto__"'))), 'FIELDS')
    rejects(() => decodeCharacterPack(wire(raw.replace('"id"', '"constructor"'))), 'FIELDS')
  })

  it('does not read getters or serialize host-specific values, and never echoes raw data in errors', () => {
    const content = sample()
    const spy = vi.fn()
    Object.defineProperty(content.manifest, 'author', { enumerable: true, get: spy })
    rejects(() => encode(content), 'FIELDS', 'manifest')
    expect(spy).not.toHaveBeenCalled()
    rejects(() => encode({ ...sample(), toJSON: spy }), 'FIELDS')
    expect(spy).not.toHaveBeenCalled()
    rejects(() => encode({ manifest: Object.create(sample().manifest), assets: {} }), 'FIELDS')
    const bad = wire(json().replace('"id"', '"private-data-token"'))
    rejects(() => decodeCharacterPack(bad), 'FIELDS')
    expect(() => decodeCharacterPack(bad)).not.toThrow(/private-data-token/)
  })

  it('does not let a software license cover portraits or additional capabilities', () => {
    const image = illustrated()
    image.manifest.license = 'MIT'
    rejects(() => encode(image), 'FIELDS')
    const unknown = sample()
    unknown.manifest.license = 'MIT'
    unknown.manifest.optional = ['sprinkle.v1']
    rejects(() => encode(unknown), 'FIELDS')
  })

  it('round-trips each closed license declaration and author without adding a new schema field', () => {
    for (const license of [
      'private-preview',
      'MIT',
      'CC0-1.0',
      'CC-BY-4.0',
      'CC-BY-NC-SA-4.0',
      'LicenseRef-Loie-Art-1.0',
    ] as const) {
      const data = sample()
      data.manifest.license = license
      data.manifest.author = '小舟 · Paper Garden'
      const bytes = encodeCharacterPack(data)
      expect(bytes[7]).toBe(1)
      const pack = decodeCharacterPack(bytes)
      expect(pack.manifest).toEqual(data.manifest)
      expect(encodeCharacterPack(pack)).toEqual(bytes)
    }
  })

  it('rejects unsupported identities, license values, versions and extra data even with a valid checksum', () => {
    const reject = (patch: object, code: string) =>
      rejects(() => decodeCharacterPack(wire(JSON.stringify({ ...sample().manifest, ...patch }))), code)
    for (const id of [
      '../other',
      'UpperCase',
      'constructor',
      'prototype',
      'x--y',
      'a-',
      'a/b',
      'a'.repeat(49),
    ])
      reject({ id }, 'ID')
    for (const version of ['1.2', '01.2.3', '1.2.3-beta', 'a.b.c', '1.2.3.4'])
      reject({ version }, 'VERSION')
    reject({ publisher: 'Test Author' }, 'ID')
    reject({ schema: { major: 2, minor: 0 } }, 'SCHEMA')
    reject({ schema: { major: 1, minor: 65536 } }, 'SCHEMA')
    for (const license of ['free', 'CC-BY-NC-SA-3.0', 'CC-BY-NC-SA-4.0 ', 'cc-by-nc-sa-4.0'])
      reject({ license }, 'ENUM')
    reject({ license: 'CC-BY-NC-SA-4.0', author: 'https://example.invalid/' }, 'TEXT')
    reject({ license: 'CC-BY-NC-SA-4.0', rights: 'private-preview' }, 'FIELDS')
    reject({ format: 'aurelia.character.local' }, 'FORMAT')
    reject({ css: 'example' }, 'FIELDS')
    reject({ appearance: { ...sample().manifest.appearance, motif: '<xml>' } }, 'ENUM')
    for (const author of [
      'x\u202Ey',
      '\uffff',
      'a\u00adb',
      'demo\u200d',
      'file:a',
      'a/b',
      'theme.css',
      '<span>',
      'https：／／name',
      'a\u034Fb',
      'a\ud800b',
      '',
    ])
      reject({ author }, 'TEXT')
    reject({ name: ['x'.repeat(37), 'name'] }, 'TEXT')
    reject({ name: ['\u0958'.repeat(36), 'name'] }, 'TEXT')
    reject({ name: ['name'] }, 'TEXT')
  })

  it('limits byte and pixel dimensions before allocation and rejects invisible images', () => {
    const data = illustrated()
    for (const w of [0, -1, NaN, 1.5, 1025, 2 ** 31]) {
      data.assets.chibi = { ...pixel(1), width: w }
      rejects(() => encode(data), 'DIMENSIONS')
    }
    data.assets.chibi = { ...pixel(1), pixels: Uint8Array.of(0) }
    rejects(() => encode(data), 'PIXELS')
    data.assets.chibi = { ...pixel(1), pixels: Uint8Array.of(1, 2, 3, 0) }
    rejects(() => encode(data), 'TRANSPARENT')
    rejects(() => encode({ ...data, assets: { portrait: pixel(1) } }), 'FIELDS')
    rejects(() => decodeCharacterPack(wire(json(), [0, 1])), 'DIMENSIONS')
    rejects(() => decodeCharacterPack(wire(json(), [1025, 1024])), 'DIMENSIONS')
    const empty = Buffer.from(encode(illustrated()))
    empty[empty.length - 1] = 0
    rejects(() => decodeCharacterPack(checksum(empty)), 'TRANSPARENT', 'assets.mecha-chibi')
  })

  it('rejects truncated, corrupted, shared or appended bytes without changing a previously accepted pack', () => {
    const bytes = encode(illustrated())
    const before = decodeCharacterPack(bytes)
    for (const index of [0, 7, 12, 32, bytes.length - 1]) {
      const damaged = bytes.slice()
      damaged[index] ^= 1
      rejects(() => decodeCharacterPack(damaged), index < 8 ? 'MAGIC' : 'CHECKSUM')
    }
    rejects(() => decodeCharacterPack(bytes.slice(0, 20)), 'LENGTH')
    rejects(() => decodeCharacterPack(bytes.slice(0, -1)), 'LENGTH')
    rejects(() => decodeCharacterPack(new Uint8Array(bytes.length + 1)), 'MAGIC')
    rejects(() => decodeCharacterPack(Buffer.concat([bytes, Buffer.alloc(1)])), 'LENGTH')
    rejects(() => decodeCharacterPack(new Uint8Array(new SharedArrayBuffer(32))), 'SIZE')
    expect(encode(before)).toEqual(bytes)
  })

  it('allows exactly 64 KiB of manifest and 16 MiB of total storage, even for four large pictures', () => {
    const pad = (text: string, bytes: number) => text + ' '.repeat(bytes - Buffer.byteLength(text))
    const padded = pad(json(), 65536)
    expect(decodeCharacterPack(wire(padded)).manifest.id).toBe('paper-wing')
    rejects(() => decodeCharacterPack(wire(padded + ' ')), 'SIZE')
    const imageBytes = MAX_PACK_BYTES - 4096
    const full = wire(
      pad(JSON.stringify(illustrated().manifest), 4096 - 32),
      [1024, 1024, 1024, 1024, 1024, 1024, 1024, 1023],
      imageBytes,
    )
    const checked = decodeCharacterPack(full)
    expect(full.length).toBe(16 * 1024 * 1024)
    expect(checked.assets['mecha-chibi']!.height).toBe(1023)
    rejects(() => decodeCharacterPack(new Uint8Array(MAX_PACK_BYTES + 1)), 'SIZE')
    const p = checked.assets.classic!
    checked.assets['mecha-chibi'] = p
    rejects(() => encode(checked), 'SIZE')
  })
})

describe('portable color and geometry invariants', () => {
  for (const mode of ['light', 'dark'] as const) {
    it('verifies all sixteen ' + mode + ' pairs independently', () => {
      let total = 0
      for (const ink of text)
        for (const fill of background) {
          const data = sample()
          data.manifest.appearance[mode][ink] =
            mode === 'light'
              ? ink === 'focus'
                ? '#888888'
                : '#707070'
              : ink === 'focus'
                ? '#606060'
                : '#808080'
          data.manifest.appearance[mode][fill] = mode === 'light' ? '#dddddd' : '#303030'
          rejects(() => encode(data), 'CONTRAST', 'appearance.' + mode + '.' + ink + '/' + fill)
          total++
        }
      const data = sample()
      data.manifest.appearance[mode]['on-primary'] = data.manifest.appearance[mode].primary
      rejects(() => encode(data), 'CONTRAST', 'appearance.' + mode + '.on-primary/primary')
      expect(total + 1).toBe(16)
    })
  }
  it('does not round near-threshold colors or invert a mode, and checks red-blue conflicts separately', () => {
    const data = sample()
    const style = data.manifest.appearance
    style.dark = style.light
    rejects(() => encode(data), 'POLARITY')
    style.dark = colors('dark')
    style.light.primary = '#767588'
    style.light['on-primary'] = '#ffffff'
    rejects(() => encode(data), 'CONTRAST')
    style.light.primary = '#00005a'
    style.light['on-primary'] = '#ff3030'
    rejects(() => encode(data), 'VIVID_PAIR')
    style.light['on-primary'] = '#FFFFFF'
    expect(decodeCharacterPack(encode(data)).manifest.appearance.light).toEqual(style.light)
  })
  it('rejects every non-hex role and unbounded or non-integer geometry', () => {
    const data = sample()
    for (const key of Object.keys(data.manifest.appearance.light) as (keyof ColorPalette)[]) {
      const bad = sample()
      bad.manifest.appearance.light[key] = 'var(--color)'
      rejects(() => encode(bad), 'COLOR')
    }
    for (const radius of [0, 1, 2.3, 21, NaN, Infinity, '3px']) {
      Object.assign(data.manifest.appearance, { radiusPx: radius })
      rejects(() => encode(data), 'RADIUS')
    }
    for (const radius of [2, 20]) {
      data.manifest.appearance.radiusPx = radius
      expect(decodeCharacterPack(encode(data)).manifest.appearance.radiusPx).toBe(radius)
    }
  })
  it('accepts current base palettes converted to six digits without changing their sources', () => {
    const convert = (source: (typeof themes)['clover']['light']) => {
      const { radius, ...colors } = source
      for (const key of Object.keys(colors) as (keyof ColorPalette)[])
        if (colors[key] === '#fff') colors[key] = '#ffffff'
      return { radius: parseInt(radius), colors }
    }
    for (const id of [...builtinThemeNames, 'glowpost'] as const) {
      const item = themes[id]
      const light = convert(item.light)
      const dark = convert(item.dark)
      const data = sample()
      data.manifest.appearance = {
        light: light.colors,
        dark: dark.colors,
        radiusPx: light.radius,
        motif: 'spark',
      }
      expect(decodeCharacterPack(encode(data)).manifest.appearance).toEqual(data.manifest.appearance)
    }
  })
})
