// Validate the complete site release allowlist before Vite copies any assets.
// No extraction, installation or execution of data submitted by an author.
import assert from 'node:assert/strict'
import { lstat, readFile, readdir, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import {
  decodeCharacterPack,
  fingerprintCharacterPack,
  MAX_PACK_BYTES,
} from '../packages/characters/src/index'
import registry from '../site/wardrobe/releases.json'

const folder = 'site/public/character-packs'
const entries = registry.entries as import('../site/wardrobe/releases').Release[]
if (!entries.length) await mkdir(folder, { recursive: true })
const revoked = new Set<string>(registry.revoked)
const seen = new Set<string>()
assert.ok((await lstat(folder)).isDirectory())
assert.ok(entries.length <= 64 && revoked.size === registry.revoked.length)
const fingerprint = /^[0-9a-f]{64}$/
for (const value of revoked) assert.match(value, fingerprint)
const allowed = new Set<string>()
for (const entry of entries) {
  assert.match(entry.fingerprint, fingerprint)
  assert.ok(!revoked.has(entry.fingerprint) && !seen.has(entry.key), 'Duplicate or revoked release')
  seen.add(entry.key)
  const file = entry.fingerprint + '.aur'
  allowed.add(file)
  const path = join(folder, file)
  const stat = await lstat(path)
  assert.ok(stat.isFile() && stat.nlink === 1 && stat.size === entry.bytes && stat.size <= MAX_PACK_BYTES)
  const bytes = await readFile(path)
  assert.equal(await fingerprintCharacterPack(bytes), entry.fingerprint)
  const { manifest: m, assets } = decodeCharacterPack(bytes)
  assert.equal(m.publisher + '/' + m.id, entry.key)
  assert.equal(m.version, entry.version)
  assert.deepEqual(m.name, entry.name)
  assert.equal(Boolean(assets.chibi), entry.hasPet)
  assert.ok(
    entry.summary.length === 2 &&
      entry.summary.every((s) => s.trim() && s.length <= 96 && !/[<>\p{C}]/u.test(s)),
  )
  const colors = m.appearance.light
  assert.deepEqual([colors.primary, colors.soft, colors.gold], entry.swatches)
}
assert.deepEqual((await readdir(folder)).sort(), [...allowed].sort(), 'Unexpected public character files')
console.log('Verified curated previews:', entries.length, 'revoked:', revoked.size)
