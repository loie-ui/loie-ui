// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  encodeCharacterPack,
  decodeCharacterPack,
  fingerprintCharacterPack,
  MAX_PACK_BYTES,
  type ColorPalette,
} from '../../packages/characters/src/index'
import {
  createCharacterCollection,
  CharacterCollectionError,
} from '../../packages/characters/src/collection'

function palette(dark: boolean): ColorPalette {
  const paper = dark ? '#10202c' : '#fafafa'
  const ink = dark ? '#fafafa' : '#10202c'
  return {
    bg: paper,
    surface: paper,
    soft: paper,
    text: ink,
    muted: ink,
    focus: ink,
    primary: ink,
    'on-primary': paper,
    line: ink,
    accent: ink,
    gold: ink,
    success: dark ? '#a0ffa4' : '#225a2a',
    danger: dark ? '#ffafaa' : '#902011',
  }
}

function sample(id = 'a', version = '1.0.0', portrait = true, publisher = 'studio', name = 'Paper') {
  const art = { width: 1, height: 1, pixels: Uint8Array.of(170, 200, 240, 255) }
  return encodeCharacterPack({
    manifest: {
      format: 'aurelia.character',
      schema: { major: 1, minor: 0 },
      publisher,
      id,
      version,
      name: ['剪纸', name],
      author: 'Studio',
      license: 'private-preview',
      required: ['palette.v1'],
      optional: portrait ? ['portrait.v1', 'extra.v2'] : [],
      appearance: { light: palette(false), dark: palette(true), radiusPx: 10, motif: 'leaf' },
    },
    assets: portrait ? { classic: art, chibi: art } : {},
  })
}

const follow = { theme: null, companion: 'follow' }
const a = 'studio/a'
const b = 'studio/b'

describe('local character collection', () => {
  it('pins both the effective theme and the companion, including follow and off', async () => {
    const repo = createCharacterCollection()
    const first = await repo.install(sample())
    const second = await repo.install(sample('b'))
    const selected = { theme: a, companion: b }
    const guard = { theme: first.fingerprint, companion: second.fingerprint }
    const request = repo.select(selected, guard)
    guard.theme = 'later mutation'
    expect(await request).toEqual(selected)
    const changed = await repo.install(sample('a', '1.1.0'))
    await expect(
      repo.select({ theme: a, companion: 'off' }, { theme: first.fingerprint }),
    ).rejects.toMatchObject({ code: 'STALE' })
    await expect(
      repo.select({ theme: b, companion: a }, { companion: first.fingerprint }),
    ).rejects.toMatchObject({ code: 'STALE' })
    await expect(
      repo.select({ theme: a, companion: 'follow' }, { theme: changed.fingerprint, companion: null }),
    ).rejects.toMatchObject({ code: 'STALE' })
    await expect(
      repo.select({ theme: null, companion: 'off' }, { theme: changed.fingerprint }),
    ).rejects.toMatchObject({ code: 'STALE' })
    expect(await repo.selection()).toEqual(selected)
    await repo.select(
      { theme: a, companion: 'follow' },
      { theme: changed.fingerprint, companion: changed.fingerprint },
    )
    expect((await repo.current()).companion?.fingerprint).toBe(changed.fingerprint)
    await repo.select({ theme: a, companion: 'off' }, { theme: changed.fingerprint, companion: null })
    expect((await repo.current()).companion).toBeUndefined()
    const palette = await repo.install(sample('b', '1.2.0', false))
    await expect(
      repo.select({ theme: null, companion: b }, { companion: second.fingerprint }),
    ).rejects.toMatchObject({ code: 'STALE' })
    await repo.select({ theme: b, companion: 'follow' }, { theme: palette.fingerprint, companion: null })
    expect((await repo.current()).companion).toBeUndefined()
    await repo.remove(a)
    await expect(
      repo.select({ theme: a, companion: 'off' }, { theme: changed.fingerprint }),
    ).rejects.toMatchObject({ code: 'STALE' })
    await repo.select(follow, { theme: null, companion: null })
    expect(await repo.selection()).toEqual(follow)
    repo.close()
  })

  it('returns only the display fields, with one isolated content snapshot for all active motion slots', async () => {
    const repo = createCharacterCollection()
    const source = decodeCharacterPack(sample('b'))
    source.manifest.schema.minor = 1
    source.manifest.optional.push('motion.v1')
    const palette = new Uint8Array(1024)
    palette.set([100, 150, 200, 255], 4)
    source.motion = {
      chibi: {
        idle: {
          width: 32,
          height: 32,
          fps: 8,
          frames: 2,
          palette,
          indices: new Uint8Array(2048).fill(1),
        },
      },
    }
    const pack = encodeCharacterPack(source)
    await repo.install(sample())
    const second = await repo.install(pack)
    await repo.select({ theme: a, companion: b })
    const current = await repo.current()
    expect(current.manifest?.id).toBe('a')
    expect(current).not.toHaveProperty('theme')
    expect(current.companion).not.toHaveProperty('bytes')
    const content = current.companion!.content
    expect(content.manifest.id).toBe('b')
    const backing = content.assets.chibi!.pixels.buffer
    expect(content.assets.classic!.pixels.buffer).toBe(backing)
    expect(content.motion!.chibi!.idle!.indices.buffer).toBe(backing)
    expect(content.motion!.chibi!.idle!.palette.buffer).toBe(backing)
    expect(backing.byteLength).toBe(pack.byteLength)
    new Uint8Array(backing).fill(0)
    current.manifest!.author = 'Changed'
    const reread = await repo.current()
    expect(reread.manifest?.author).toBe('Studio')
    expect(reread.companion?.fingerprint).toBe(second.fingerprint)
    expect(reread.companion!.content.motion!.chibi!.idle!.indices[0]).toBe(1)
    const publicReads = [
      await repo.inspect(pack),
      (await repo.get(b))!,
      (await repo.resolve()).companion!,
    ]
    for (const result of publicReads) {
      expect(result.content.assets.chibi!.pixels.buffer).not.toBe(result.bytes.buffer)
      expect(result.content.motion!.chibi!.idle!.indices.buffer).not.toBe(result.bytes.buffer)
      result.bytes.fill(0)
      expect(result.content.assets.chibi!.pixels[3]).toBe(255)
      expect(result.content.motion!.chibi!.idle!.indices[0]).toBe(1)
    }
    expect((await repo.get(b))?.bytes).toEqual(pack)
    repo.close()
  })

  it('shares one private file preview but never lends its buffer to the installed copy', async () => {
    const repo = createCharacterCollection()
    const bytes = sample()
    const file = new Blob([new Uint8Array(bytes)])
    Object.defineProperty(file, 'arrayBuffer', {
      get() {
        throw Error('Unexpected accessor')
      },
    })
    const preview = await repo.inspectFile(file)
    expect(preview.content.assets.chibi!.pixels.buffer).toBe(preview.bytes.buffer)
    expect(preview.bytes).toEqual(bytes)
    const installed = await repo.install(preview.bytes, { expectedFingerprint: preview.fingerprint })
    preview.content.assets.chibi!.pixels.fill(0)
    expect((await repo.get(installed.key))!.bytes).toEqual(bytes)
    await expect(
      repo.install(preview.bytes, { expectedFingerprint: preview.fingerprint }),
    ).rejects.toMatchObject({ code: 'CHECKSUM' })
    await expect(repo.inspectFile(new Blob())).rejects.toMatchObject({ code: 'SIZE' })
    await expect(repo.inspectFile(new Blob([new Uint8Array(MAX_PACK_BYTES + 1)]))).rejects.toMatchObject({
      code: 'SIZE',
    })
    await expect(repo.inspectFile({} as Blob)).rejects.toMatchObject({ code: 'LIMIT' })
    repo.close()
    await expect(repo.inspectFile(file)).rejects.toMatchObject({ code: 'CLOSED' })
  })

  it('protects healthy entries from cleanup and makes repeated unavailable removal harmless', async () => {
    const repo = createCharacterCollection()
    const first = await repo.install(sample(), { apply: true })
    expect(await repo.catalog()).toEqual({ items: [first], unavailable: [] })
    expect(await repo.unavailable()).toEqual([])
    await expect(repo.removeUnavailable(a, first.fingerprint)).rejects.toMatchObject({ code: 'STALE' })
    expect(await repo.selection()).toEqual({ theme: a, companion: 'follow' })
    await repo.remove(a)
    expect(await repo.removeUnavailable(a, first.fingerprint)).toBe(false)
    expect(await repo.catalog()).toEqual({ items: [], unavailable: [] })
    repo.close()
  })
  it('previews detached data in an isolated memory instance without applying or installing it', async () => {
    const repo = createCharacterCollection()
    const bytes = sample()
    const inspecting = repo.inspect(bytes)
    bytes.fill(0)
    const preview = await inspecting
    expect(preview.bytes).toEqual(sample())
    expect(preview.content.warnings).toEqual(['extra.v2'])
    expect(preview.key).toBe(a)
    expect(await repo.list()).toEqual([])
    expect(await repo.selection()).toEqual(follow)
    const received = await repo.install(preview.bytes)
    expect(received).toMatchObject({
      key: a,
      fingerprint: preview.fingerprint,
      bytes: bytes.length,
      canRollback: false,
      hasCompanion: true,
      warnings: ['extra.v2'],
      recovered: false,
    })
    expect(await repo.selection()).toEqual(follow)
    expect(await createCharacterCollection().list()).toEqual([])
    repo.close()
  })

  it('keeps a private snapshot on install and never leaks stored buffers or mutable preferences', async () => {
    const repo = createCharacterCollection()
    const source = Buffer.from(sample())
    const install = repo.install(source, { apply: true })
    source.fill(0)
    const result = await install
    result.manifest.author = 'Other'
    const selected = await repo.select({ theme: a, companion: 'off' })
    selected.companion = 'follow'
    const first = await repo.get(a)
    first!.bytes.fill(1)
    first!.content.assets.chibi!.pixels.fill(0)
    first!.content.manifest.name[0] = '临时'
    const current = await repo.resolve()
    expect(current.selection).toEqual({ theme: a, companion: 'off' })
    expect(current.companion).toBeUndefined()
    expect(current.theme?.bytes).toEqual(sample())
    expect(current.theme?.content.manifest.name[0]).toBe('剪纸')
    expect(current.theme?.content.assets.chibi?.pixels[3]).toBe(255)
    expect((await repo.list())[0].manifest.author).toEqual('Studio')
    repo.close()
  })

  it('keeps same-name publishers separate and leaves individually selected pets untouched when the theme is removed', async () => {
    const repo = createCharacterCollection()
    await repo.install(sample(), { apply: true })
    const pair = await repo.resolve()
    expect(pair.theme).toBe(pair.companion)
    const other = await repo.install(sample('a', '1.0.0', true, 'other-studio'))
    expect(other.key).toBe('other-studio/a')
    expect(await repo.list()).toHaveLength(2)
    await repo.select({ theme: a, companion: other.key })
    expect(await repo.remove(a)).toBe(true)
    const mixed = await repo.resolve()
    expect(mixed.selection).toEqual({ theme: null, companion: other.key })
    expect(mixed.theme).toBeUndefined()
    expect(mixed.companion?.key).toBe(other.key)
    expect(await repo.remove(a)).toBe(false)
    await repo.install(sample('b'), { apply: true })
    expect((await repo.resolve()).companion?.key).toBe(other.key)
    await repo.remove(other.key)
    expect(await repo.selection()).toEqual({ theme: b, companion: 'off' })
    expect(await repo.get(other.key)).toBeUndefined()
    repo.close()
  })

  it('preserves explicit off and rejects missing or portrait-free pet choices without losing the current selection', async () => {
    const repo = createCharacterCollection()
    await repo.install(sample())
    await repo.install(sample('b', '1.0.0', false))
    expect(await repo.select({ theme: b, companion: 'follow' })).toEqual({
      theme: b,
      companion: 'follow',
    })
    expect((await repo.resolve()).companion).toBeUndefined()
    await repo.select({ theme: a, companion: 'off' })
    await expect(repo.select({ theme: b, companion: b })).rejects.toMatchObject({ code: 'NO_COMPANION' })
    await expect(repo.select({ theme: 'bad', companion: 'off' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
    await expect(repo.select({ theme: null, companion: 'unknown' })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    })
    expect(await repo.selection()).toEqual({ theme: a, companion: 'off' })
    await repo.install(sample('b', '1.0.1', true), { apply: true })
    expect(await repo.selection()).toEqual({ theme: b, companion: 'off' })
    repo.close()
  })

  it('clears only the unavailable slot when an installed pet is replaced by a palette', async () => {
    const repo = createCharacterCollection()
    await repo.install(sample())
    await repo.install(sample('b'))
    await repo.select({ theme: a, companion: b })
    await repo.install(sample('b', '1.0.1', false))
    expect(await repo.selection()).toEqual({ theme: a, companion: 'off' })
    expect((await repo.rollback(b)).hasCompanion).toBe(true)
    expect(await repo.selection()).toEqual({ theme: a, companion: 'off' })
    await repo.select({ theme: a, companion: b })
    await repo.rollback(b)
    expect(await repo.selection()).toEqual({ theme: a, companion: 'off' })
    repo.close()
  })

  it('deduplicates files, rejects same-version substitution and stale confirmations, and keeps one reversible backup', async () => {
    const repo = createCharacterCollection()
    const initial = await repo.install(sample(), { apply: true, expectedCurrent: null })
    await expect(repo.rollback(a)).rejects.toMatchObject({ code: 'NO_ROLLBACK' })
    await expect(repo.rollback(b)).rejects.toMatchObject({ code: 'NOT_FOUND' })
    await expect(repo.install(sample('a', '1.0.0', false))).rejects.toMatchObject({
      code: 'VERSION_CONFLICT',
    })
    const v2 = sample('a', '1.0.2')
    const preview = await repo.inspect(v2)
    await expect(repo.install(v2, { expectedFingerprint: initial.fingerprint })).rejects.toMatchObject({
      code: 'STALE',
    })
    await expect(repo.install(v2, { expectedCurrent: null })).rejects.toMatchObject({ code: 'STALE' })
    expect((await repo.get(a))?.fingerprint).toBe(initial.fingerprint)
    const installed = await repo.install(v2, {
      expectedCurrent: initial.fingerprint,
      expectedFingerprint: preview.fingerprint,
    })
    await expect(repo.install(sample('a', '1.0.0', false))).rejects.toMatchObject({
      code: 'VERSION_CONFLICT',
    })
    expect(await repo.install(v2)).toEqual(installed)
    expect(await repo.list()).toEqual([installed])
    const latest = await repo.install(sample('a', '1.0.10'))
    expect(latest.previousVersion).toBe('1.0.2')
    await expect(repo.install(sample())).rejects.toMatchObject({ code: 'DOWNGRADE' })
    expect((await repo.rollback(a)).fingerprint).toBe(installed.fingerprint)
    expect((await repo.rollback(a)).fingerprint).toBe(latest.fingerprint)
    expect((await repo.resolve()).theme?.content.manifest.version).toBe('1.0.10')
    repo.close()
  })

  it('rejects untrusted, truncated, over-budget or changed data before altering any active copy', async () => {
    const repo = createCharacterCollection()
    const first = await repo.install(sample(), { apply: true })
    const candidate = await repo.inspect(sample('b'))
    candidate.bytes.fill(0)
    await expect(repo.install(candidate.bytes, { apply: true })).rejects.toMatchObject({ code: 'MAGIC' })
    await expect(repo.install(new Uint8Array(MAX_PACK_BYTES + 1))).rejects.toMatchObject({
      code: 'LIMIT',
    })
    await expect(repo.install(new Uint8Array())).rejects.toMatchObject({ code: 'LENGTH' })
    expect((await repo.get(a))?.fingerprint).toEqual(first.fingerprint)
    expect(await repo.selection()).toEqual({ theme: a, companion: 'follow' })
    expect((await repo.list())[0].canRollback).toBe(false)
    repo.close()
  })

  it('keeps shelf order and rejects stale remove or rollback buttons', async () => {
    const repo = createCharacterCollection()
    const old = await repo.install(sample())
    await repo.install(sample('b'))
    await repo.install(sample(), { apply: true })
    const next = await repo.install(sample('a', '1.0.1'))
    expect((await repo.list()).map((item) => item.key)).toEqual([a, b])
    await expect(repo.rollback(a, old.fingerprint)).rejects.toMatchObject({ code: 'STALE' })
    await expect(repo.remove(a, old.fingerprint)).rejects.toMatchObject({ code: 'STALE' })
    expect((await repo.get(a))?.fingerprint).toBe(next.fingerprint)
    expect((await repo.rollback(a, next.fingerprint)).fingerprint).toBe(old.fingerprint)
    expect(await repo.remove(a, old.fingerprint)).toBe(true)
    expect(await repo.selection()).toEqual(follow)
    repo.close()
  })

  it('checks the confirmed backup when the active version returned to the same fingerprint', async () => {
    const repo = createCharacterCollection()
    try {
      const first = await repo.install(sample(), { apply: true })
      const second = await repo.install(sample('a', '2.0.0'))
      const shown = (await repo.view()).catalog.items[0]
      // A peer installs v3 and then restores v2 before this confirmation.
      const third = await repo.install(sample('a', '3.0.0'))
      const again = await repo.rollback(a, third.fingerprint)
      expect(again.fingerprint).toBe(shown.fingerprint)
      await expect(repo.rollback(a, shown.fingerprint, first.fingerprint)).rejects.toMatchObject({
        code: 'STALE',
      })
      expect(first.previousFingerprint).toBeUndefined()
      expect(second.previousFingerprint).toBe(first.fingerprint)
      expect(shown.previousFingerprint).toBe(first.fingerprint)
      expect(again.previousFingerprint).toBe(third.fingerprint)
      const fresh = (await repo.catalog()).items[0]
      expect(fresh).toMatchObject({
        fingerprint: second.fingerprint,
        previousFingerprint: third.fingerprint,
      })
      expect((await repo.rollback(a, fresh.fingerprint, fresh.previousFingerprint)).fingerprint).toBe(
        third.fingerprint,
      )
    } finally {
      repo.close()
    }
  })

  it('does not re-enable a recently disabled companion when an old page only changes the palette', async () => {
    const repo = createCharacterCollection()
    try {
      await repo.install(sample())
      const pet = await repo.install(sample('b'))
      const next = await repo.install(sample('c'))
      const old = await repo.select({ theme: a, companion: b })
      const latest = await repo.select({ theme: a, companion: 'off' })
      const change = repo.select(
        { theme: next.key, companion: b },
        {
          theme: next.fingerprint,
          companion: pet.fingerprint,
          previous: old,
        },
      )
      // The caller can reuse state objects. Snapshot the guard before enqueue.
      old.companion = 'off'
      await expect(change).rejects.toMatchObject({ code: 'STALE' })
      expect(await repo.selection()).toEqual(latest)
      const protectedChange = repo.select({ theme: next.key, companion: 'off' }, { previous: latest })
      latest.theme = null
      await expect(protectedChange).resolves.toEqual({ theme: next.key, companion: 'off' })
      await expect(
        repo.select({ theme: a, companion: 'follow' }, { previous: { theme: a, companion: 'off' } }),
      ).rejects.toMatchObject({ code: 'STALE' })
      expect(await repo.selection()).toEqual({ theme: next.key, companion: 'off' })
    } finally {
      repo.close()
    }
  })

  it('applies switches in invocation order and recovers the queue after a rejected mutation', async () => {
    const repo = createCharacterCollection()
    const second = { theme: b, companion: a }
    const steps = [
      repo.install(sample()),
      repo.install(sample('b')),
      repo.select({ theme: a, companion: 'off' }),
      repo.select(second),
      repo.select({ theme: 'missing', companion: 'follow' }),
      repo.select({ theme: a, companion: 'follow' }),
    ]
    second.companion = 'off'
    const results = await Promise.allSettled(steps)
    expect(results.map((r) => r.status)).toEqual([
      'fulfilled',
      'fulfilled',
      'fulfilled',
      'fulfilled',
      'rejected',
      'fulfilled',
    ])
    expect(results[3]).toMatchObject({ value: { theme: b, companion: a } })
    expect(await repo.selection()).toEqual({ theme: a, companion: 'follow' })
    repo.close()
  })

  it('bounds installed identities, permits updates at capacity and releases the slot on removal', async () => {
    const repo = createCharacterCollection()
    for (let i = 0; i < 32; i++) await repo.install(sample('item' + i))
    await expect(repo.install(sample(), { apply: true })).rejects.toMatchObject({ code: 'LIMIT' })
    expect(await repo.selection()).toEqual(follow)
    await repo.install(sample('item1', '1.0.1'))
    await repo.remove('studio/item4')
    await repo.install(sample())
    expect(await repo.list()).toHaveLength(32)
    repo.close()
  })

  it('counts rollback copies against the byte budget and releases them on removal', async () => {
    const repo = createCharacterCollection()
    const pixels = new Uint8Array(1024 * 1024 * 4)
    pixels[3] = 255
    const art = { width: 1024, height: 1024, pixels }
    const large = (id: string, version = '1.0.0') => {
      const { manifest } = decodeCharacterPack(sample(id, version))
      return encodeCharacterPack({ manifest, assets: { chibi: art, classic: art } })
    }
    try {
      // Seven 8 MiB pairs fit. The eighth crosses the cap by the headers
      // and manifests, even though fewer than 32 identities are installed.
      for (const id of ['a', 'b', 'c', 'd']) await repo.install(large(id))
      for (const id of ['a', 'b', 'c']) await repo.install(large(id, '1.0.1'))
      await expect(repo.install(large('d', '1.0.1'), { apply: true })).rejects.toMatchObject({
        code: 'LIMIT',
      })
      expect(await repo.selection()).toEqual(follow)
      expect((await repo.get('studio/d'))?.content.manifest.version).toBe('1.0.0')
      await repo.remove(a)
      expect((await repo.install(large('d', '1.0.1'))).canRollback).toBe(true)
    } finally {
      repo.close()
    }
  }, 30000)

  it('does not fall back to pretending unpersisted memory data has been saved', async () => {
    const repo = createCharacterCollection({ storage: 'indexeddb' })
    expect((await repo.inspect(sample())).key).toBe(a)
    await expect(repo.list()).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' })
    await expect(repo.install(sample())).rejects.toMatchObject({ code: 'STORAGE_UNAVAILABLE' })
    repo.close()
  })

  it('applies the host revocation snapshot before preview or installation', async () => {
    const revokedFingerprints = [await fingerprintCharacterPack(sample())]
    const repo = createCharacterCollection({ revokedFingerprints })
    revokedFingerprints.length = 0
    await expect(repo.inspect(sample())).rejects.toMatchObject({ code: 'REVOKED' })
    await expect(repo.install(sample(), { apply: true })).rejects.toMatchObject({ code: 'REVOKED' })
    expect(await repo.list()).toEqual([])
    expect(await repo.selection()).toEqual(follow)
    await repo.install(sample('b'))
    expect(await repo.list()).toHaveLength(1)
    repo.close()
  })

  it('reclaims the repository and refuses pending work after explicit disposal', async () => {
    expect(() => createCharacterCollection({ namespace: '\u0000' })).toThrow(CharacterCollectionError)
    const repo = createCharacterCollection()
    const pending = repo.install(sample())
    repo.close()
    repo.close()
    await expect(pending).rejects.toMatchObject({ code: 'CLOSED' })
    await expect(repo.list()).rejects.toMatchObject({ code: 'CLOSED' })
    await expect(repo.inspect(sample())).rejects.toMatchObject({ code: 'CLOSED' })
  })
})
