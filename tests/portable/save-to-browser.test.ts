// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  encodeCharacterPack,
  fingerprintCharacterPack,
  MAX_PACK_BYTES,
} from '../../packages/characters/src/index'
import { createCharacterCollection } from '../../packages/characters/src/collection'

function pack(id = 'sky', version = '1.0.0', edge = 1) {
  function palette(bg: string, text: string) {
    return {
      bg,
      surface: bg,
      soft: bg,
      text,
      muted: text,
      line: text,
      primary: text,
      'on-primary': bg,
      success: text,
      danger: text,
      focus: text,
      gold: text,
      accent: text,
    }
  }
  const pixels = new Uint8Array(edge * edge * 4)
  pixels[3] = 255
  const art = { width: edge, height: edge, pixels }
  return encodeCharacterPack({
    manifest: {
      format: 'aurelia.character',
      schema: { major: 1, minor: 0 },
      publisher: 'test',
      id,
      version,
      name: ['星光', 'Star'],
      author: 'Studio',
      license: 'private-preview',
      required: ['palette.v1', 'portrait.v1'],
      optional: [],
      appearance: {
        light: palette('#ffffff', '#111111'),
        dark: palette('#111111', '#ffffff'),
        radiusPx: 10,
        motif: 'leaf',
      },
    },
    assets: { chibi: art, classic: art },
  })
}

describe('saving a memory collection', () => {
  it('returns one ordered view without lending the selected portrait or the installed bytes', async () => {
    const memory = createCharacterCollection()
    try {
      const first = await memory.install(pack(), { apply: true })
      const before = memory.view()
      const update = memory.install(pack('sky', '1.1.0'), { apply: true })
      const [view, second] = await Promise.all([before, update])
      expect(view.catalog.items[0].fingerprint).toBe(first.fingerprint)
      expect(view.current.companion?.fingerprint).toBe(first.fingerprint)
      expect(view.current.manifest?.version).toBe('1.0.0')
      const latest = await memory.view()
      expect(latest.catalog.items[0].fingerprint).toBe(second.fingerprint)
      expect(latest.current.companion?.fingerprint).toBe(second.fingerprint)
      latest.current.companion!.content.assets.chibi!.pixels[3] = 0
      latest.current.selection.theme = null
      latest.catalog.items[0].manifest.name[0] = '修改'
      expect(await memory.view()).toMatchObject({
        current: { selection: { theme: 'test/sky' }, companion: { fingerprint: second.fingerprint } },
        catalog: { items: [{ manifest: { name: ['星光', 'Star'] }, canRollback: true }] },
      })
    } finally {
      memory.close()
    }
  })

  it('checks the preview, old version and revocation before opening browser storage', async () => {
    const blocked = pack('sky', '2.0.0')
    const revokedFingerprints = [await fingerprintCharacterPack(blocked)]
    const memory = createCharacterCollection({ revokedFingerprints })
    revokedFingerprints.length = 0
    try {
      const first = await memory.install(pack(), { apply: true })
      const next = pack('sky', '1.1.0')
      const sameVersion = pack('sky', '1.0.0', 2)
      const before = await memory.view()
      for (const [pending, code] of [
        [{ bytes: next, expectedCurrent: null }, 'STALE'],
        [{ bytes: next, expectedFingerprint: first.fingerprint }, 'STALE'],
        [{ bytes: blocked }, 'REVOKED'],
        [{ bytes: sameVersion }, 'VERSION_CONFLICT'],
        [{ bytes: pack('sky', '0.9.0') }, 'DOWNGRADE'],
        [{ bytes: new Uint8Array(MAX_PACK_BYTES + 1) }, 'LIMIT'],
      ] as const) {
        await expect(memory.saveToBrowser({ ...pending, apply: true })).rejects.toMatchObject({ code })
      }
      // Node has no IndexedDB. A valid upgrade must leave the active version
      // and its rollback state alone even after planning the new selection.
      await expect(memory.saveToBrowser({ bytes: next, apply: true })).rejects.toMatchObject({
        code: 'STORAGE_UNAVAILABLE',
      })
      expect(await memory.view()).toEqual(before)
      expect((await memory.install(next)).previousVersion).toBe('1.0.0')
    } finally {
      memory.close()
    }
  })

  it('enforces the combined count before attempting a transfer', async () => {
    const memory = createCharacterCollection()
    try {
      for (let i = 0; i < 32; i++) await memory.install(pack('item' + i))
      await expect(memory.saveToBrowser({ bytes: pack(), apply: true })).rejects.toMatchObject({
        code: 'LIMIT',
      })
      const view = await memory.view()
      expect(view.catalog.items).toHaveLength(32)
      expect(view.current.selection.theme).toBeNull()
    } finally {
      memory.close()
    }
  })

  it('counts retained versions against the 64 MiB budget even during a pending update', async () => {
    const memory = createCharacterCollection()
    try {
      for (const id of ['a', 'b', 'c', 'd']) await memory.install(pack(id, '1.0.0', 1024))
      for (const id of ['a', 'b', 'c']) await memory.install(pack(id, '1.1.0', 1024))
      await expect(memory.saveToBrowser({ bytes: pack('d', '1.1.0', 1024) })).rejects.toMatchObject({
        code: 'LIMIT',
      })
      expect((await memory.get('test/d'))?.content.manifest.version).toBe('1.0.0')
    } finally {
      memory.close()
    }
  }, 30000)

  it('rejects disposed sources, cancels queued work and refuses persistent-to-persistent saves', async () => {
    const memory = createCharacterCollection()
    const pending = memory.saveToBrowser({ bytes: pack() })
    memory.close()
    await expect(pending).rejects.toMatchObject({ code: 'CLOSED' })
    await expect(memory.saveToBrowser()).rejects.toMatchObject({ code: 'CLOSED' })
    await expect(memory.view()).rejects.toMatchObject({ code: 'CLOSED' })
    const persistent = createCharacterCollection({ storage: 'indexeddb' })
    try {
      await expect(persistent.saveToBrowser()).rejects.toMatchObject({ code: 'STORAGE_INVALID' })
    } finally {
      persistent.close()
    }
  })
})
