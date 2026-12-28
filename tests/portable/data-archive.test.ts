// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  truncateSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { beforeAll, afterAll, it, expect } from 'vitest'
import {
  decodeCharacterPack,
  encodeCharacterPack,
  MAX_PACK_BYTES,
} from '../../packages/characters/src/index'

const root = fileURLToPath(new URL('../../', import.meta.url))
let fixture: string
const pack = (output: string, source = 'article.aur') =>
  spawnSync(process.execPath, ['scripts/character-data.mjs', source, output], {
    cwd: fixture,
    encoding: 'utf8',
    timeout: 20000,
  })

function sample() {
  const { light, dark } = JSON.parse(
    readFileSync(join(root, 'skills/aurelia-theme/scripts/sample.json'), 'utf8'),
  )
  delete light.radius
  delete dark.radius
  return encodeCharacterPack({
    manifest: {
      format: 'aurelia.character',
      schema: { major: 1, minor: 0 },
      publisher: 'studio',
      id: 'paper',
      name: ['纸鹤', 'Paper Crane'],
      author: 'Aurelia',
      version: '1.0.0',
      license: 'private-preview',
      required: ['palette.v1'],
      optional: [],
      appearance: { light, dark, motif: 'wing', radiusPx: 8 },
    },
    assets: {},
  })
}

beforeAll(() => {
  fixture = mkdtempSync(join(tmpdir(), 'au-carrier-test-'))
  mkdirSync(join(fixture, 'scripts'))
  mkdirSync(join(fixture, 'artifacts'))
  mkdirSync(join(fixture, 'packages/characters/dist'), { recursive: true })
  writeFileSync(join(fixture, 'package.json'), '{"private":true,"type":"module"}')
  copyFileSync(join(root, 'scripts/character-data.mjs'), join(fixture, 'scripts/character-data.mjs'))
  // Tests can run before dist exists. Compile just the local codec in a
  // disposable project and never write to the checkout's delivery folder.
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      "import {build,stop} from 'esbuild';try {await build({entryPoints:['packages/characters/src/index.ts'],outfile:process.argv[1],format:'esm',bundle:true,platform:'node'})}finally{await stop()}",
      join(fixture, 'packages/characters/dist/index.js'),
    ],
    { cwd: root, timeout: 15000 },
  )
  writeFileSync(join(fixture, 'article.aur'), sample())
})
afterAll(() => {
  if (fixture) rmSync(fixture, { recursive: true, force: true })
})

it('packages only four local files and leaves repeatable, byte-stable output', () => {
  const output = 'artifacts/samples'
  const first = pack(output)
  expect(first.status, first.stderr).toBe(0)
  const details = JSON.parse(first.stdout)
  expect(details).toEqual({
    name: '@loie-ui/local-studio--paper',
    version: '1.0.0',
    filename: 'loie-ui-local-studio--paper-1.0.0.tgz',
    sha256: createHash('sha256').update(sample()).digest('hex'),
    files: ['NOTICE.md', 'README.md', 'character.aur', 'package.json'],
    warnings: [],
  })
  const file = join(fixture, output, details.filename)
  const snapshot = readFileSync(file)
  expect(snapshot[0]).toBe(0x1f)
  const again = pack(resolve(fixture, output))
  expect(again.status, again.stderr).toBe(0)
  expect(readFileSync(file)).toEqual(snapshot)
  expect(readdirSync(join(fixture, output))).toEqual([details.filename])
}, 30000)

it.each([4, 5])(
  'delivers v%i motion unchanged in the inert four-file data carrier',
  (version) => {
    const { manifest } = decodeCharacterPack(sample())
    const portrait = { width: 1, height: 1, pixels: Uint8Array.of(11, 22, 33, 255) }
    const palette = new Uint8Array(1024)
    palette.set([40, 50, 60, 255])
    const idle = { width: 32, height: 32, fps: 8, frames: 2, palette, indices: new Uint8Array(2048) }
    const bytes = encodeCharacterPack({
      manifest: {
        ...manifest,
        version: '1.' + (version - 1) + '.0',
        schema: { major: 1, minor: version - 1 },
        required: [
          'palette.v1',
          'portrait.v1',
          'motion.v1',
          version === 4 ? 'repertoire.v1' : 'ambient.v1',
        ],
      },
      assets: { chibi: portrait, classic: portrait },
      motion: {
        classic:
          version === 4
            ? { idle, nod: idle }
            : { idle, password: idle, ribbon: idle, hearing: idle, routine10: idle },
      },
    })
    expect(bytes[7]).toBe(version)
    const source = 'v' + version + '.aur'
    const out = 'artifacts/v' + version
    writeFileSync(join(fixture, source), bytes)
    const result = pack(out, source)
    expect(result.status, result.stderr).toBe(0)
    const report = JSON.parse(result.stdout)
    expect(report.files).toEqual(['NOTICE.md', 'README.md', 'character.aur', 'package.json'])
    expect(report.sha256).toBe(createHash('sha256').update(bytes).digest('hex'))
    const tar = gunzipSync(readFileSync(join(fixture, out, report.filename)), {
      maxOutputLength: 1024 * 1024,
    })
    expect(tar.includes('package/character.aur')).toBe(true)
    expect(tar.includes(Buffer.from(bytes))).toBe(true)
  },
  30000,
)

it('will not overwrite another archive for the same content version', () => {
  const out = join(fixture, 'artifacts/versions')
  mkdirSync(out)
  const name = 'loie-ui-local-studio--paper-1.0.0.tgz'
  writeFileSync(join(out, name), 'previous')
  const result = pack(out)
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('Another archive exists')
  expect(readFileSync(join(out, name), 'utf8')).toBe('previous')
  expect(readdirSync(out)).toEqual([name])
}, 20000)

it('rejects output redirection, damaged and oversized payloads before packing', () => {
  for (const output of [
    '.',
    'outside',
    'artifacts/../outside',
    'artifacts/.hidden',
    'artifacts/local/../new',
  ])
    expect(pack(output).status).toBe(1)
  const broken = sample()
  broken[broken.length - 1] ^= 1
  writeFileSync(join(fixture, 'damaged.aur'), broken)
  expect(pack('artifacts/failed', 'damaged.aur').stderr).toContain('CHECKSUM')
  truncateSync(join(fixture, 'damaged.aur'), MAX_PACK_BYTES + 1)
  expect(pack('artifacts/failed', 'damaged.aur').status).toBe(1)
  expect(pack('artifacts/failed', 'package.json').status).toBe(1)
  expect(readdirSync(join(fixture, 'artifacts'))).not.toContain('failed')
})

it.skipIf(process.platform === 'win32')('does not follow input, output or intermediate symlinks', () => {
  const path = join(fixture, 'sink')
  mkdirSync(path)
  symlinkSync(path, join(fixture, 'artifacts/alias'), 'dir')
  symlinkSync(join(fixture, 'article.aur'), join(fixture, 'alias.aur'))
  expect(pack('artifacts/alias').status).toBe(1)
  expect(pack('artifacts/alias/child').status).toBe(1)
  expect(pack('artifacts/failed', 'alias.aur').status).toBe(1)
  expect(readdirSync(path)).toEqual([])
})
