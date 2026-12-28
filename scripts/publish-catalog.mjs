// Pages-only assembly. The second checkout is data. Never import its code,
// install a dependency there or use a path supplied by an external pack.
import assert from 'node:assert/strict'
import {
  lstatSync,
  readFileSync as read,
  writeFileSync as write,
  readdirSync,
  mkdirSync,
  rmSync,
  renameSync,
  existsSync,
  realpathSync,
} from 'node:fs'
import { resolve, join } from 'node:path'
import { createHash } from 'node:crypto'
import { decodeCharacterPack, MAX_PACK_BYTES } from '../packages/characters/dist/index.js'
const load = (file) => JSON.parse(read(file))
const root = resolve(process.argv[2] ?? '')
assert(process.argv.length === 3 && realpathSync(root) === root && lstatSync(root).isDirectory())
const dist = resolve('dist'),
  dest = join(dist, 'character-packs')
const manifest = load('site/cast/catalog.json')
const roster = load('site/cast/roster.json')
const approved = new Map(manifest.entries.map((row) => [row.fingerprint, row]))
assert.equal(approved.size, 50)
assert.equal(roster.length, 25)
const index = join(dist, 'index.html')
const html = read(index, 'utf8')
assert(html.includes('</head>') && !html.includes('name="loie-catalog"'))
assert(!existsSync(dest) || (lstatSync(dest).isDirectory() && readdirSync(dest).length === 0))
const sha = (b) => createHash('sha256').update(b).digest('hex')
const staging = join(dist, '.assembling-catalog')
mkdirSync(staging)
try {
  const published = new Set()
  for (const role of roster)
    for (const frame of ['half', 'full']) {
      const id = role[frame]
      assert.match(id, /^[a-f0-9]{64}$/)
      assert(!published.has(id) && !manifest.revoked.includes(id))
      const entry = approved.get(id)
      const firstParty = role.id === 'xiaobaici'
      const path = join(
        root,
        firstParty ? 'catalog' : 'noncommercial/catalog',
        'character-packs',
        id + '.aur',
      )
      assert.equal(realpathSync(path), path)
      const stat = lstatSync(path)
      assert(stat.isFile() && stat.size > 0 && stat.size <= MAX_PACK_BYTES && stat.size === entry.bytes)
      const bytes = read(path)
      assert.equal(sha(bytes), id)
      const { manifest: m, assets, motion, warnings } = decodeCharacterPack(bytes)
      assert.deepEqual(warnings, [])
      assert.equal(m.publisher + '/' + m.id, entry.key)
      assert.equal(m.version, entry.version)
      assert.deepEqual(m.name, entry.name)
      assert.deepEqual(m.appearance, role.manifest.appearance)
      assert.equal(m.license, firstParty ? 'LicenseRef-Loie-Art-1.0' : 'CC-BY-NC-SA-4.0')
      assert(assets.classic && assets.chibi && entry.hasPet)
      assert.equal(!!motion?.classic, role.animated)
      assert.equal(!!assets.mecha, role.id === 'firefly-jk')
      if (frame === 'half') assert.deepEqual(m, role.manifest)
      write(join(staging, id + '.aur'), bytes, { flag: 'wx' })
      published.add(id)
    }
  assert.equal(published.size, approved.size)
  let total = 0
  for (const name of readdirSync(dist, { recursive: true })) {
    const file = lstatSync(join(dist, name))
    assert(file.isDirectory() || file.isFile())
    if (file.isFile()) total += file.size
  }
  assert(total < 950000000, 'Site exceeds deployment budget')
  if (existsSync(dest)) assert.equal(readdirSync(dest).length, 0)
  renameSync(staging, dest)
  write(index, html.replace('</head>', '<meta name="loie-catalog" content="1.1.0">\n  </head>'))
  console.log('Verified and mounted', published.size, 'same-origin packs;', total, 'site bytes')
} finally {
  if (existsSync(staging)) rmSync(staging, { recursive: true, force: true })
}
