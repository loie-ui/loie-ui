// @vitest-environment node
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  truncateSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { afterAll, beforeAll, expect, it } from 'vitest'
import {
  encodeCharacterPack,
  decodeCharacterPack,
  MAX_PACK_BYTES,
} from '../../packages/characters/src/index'

const root = fileURLToPath(new URL('../../', import.meta.url))
const tool = 'scripts/character-transfer.mjs'
const header = 84
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest()
let dir: string
function run(...args: string[]) {
  return spawnSync(process.execPath, [tool, ...args], { cwd: dir, encoding: 'utf8', timeout: 15000 })
}
function sample(container: 1 | 2 | 3 | 4 | 5) {
  const { light, dark } = JSON.parse(
    readFileSync(join(root, 'skills/aurelia-theme/scripts/sample.json'), 'utf8'),
  )
  delete light.radius
  delete dark.radius
  const portrait = { width: 1, height: 1, pixels: Uint8Array.of(10, 20, 30, 255) }
  const palette = new Uint8Array(1024)
  palette.set([55, 80, 135, 255])
  const idle = { width: 32, height: 32, frames: 2, fps: 6, palette, indices: new Uint8Array(2048) }
  return Buffer.from(
    encodeCharacterPack({
      manifest: {
        format: 'aurelia.character',
        schema: { major: 1, minor: container - 1 },
        publisher: 'studio',
        id: 'paper',
        name: ['纸鹤', 'Paper'],
        author: 'Studio',
        version: '1.0.' + container,
        license: 'private-preview',
        required: [
          'palette.v1',
          ...(container > 1 ? ['portrait.v1', 'motion.v1'] : []),
          ...(container === 3 ? ['carry.v1'] : []),
          ...(container === 4 ? ['repertoire.v1'] : []),
          ...(container === 5 ? ['ambient.v1'] : []),
        ],
        optional: [],
        appearance: { light, dark, motif: 'wing', radiusPx: 10 },
      },
      assets: container === 1 ? {} : { chibi: portrait, classic: portrait },
      ...(container > 1
        ? {
            motion: {
              chibi: {
                idle,
                ...(container === 3 ? { lift: idle } : {}),
                ...(container === 4 ? { dance: idle } : {}),
                ...(container === 5
                  ? { ribbon: idle, password: idle, sidestep: idle, routine01: idle }
                  : {}),
              },
            },
          }
        : {}),
    }),
  )
}
// Independent writer for malformed fixtures. Recompute the outer checksum
// when testing inner validation, including streams with valid prefixes.
function envelope(raw: Buffer, payload = deflateRawSync(raw), alter?: (meta: Buffer) => void) {
  const meta = Buffer.alloc(header)
  meta.write('AURZXFER')
  meta[8] = 1
  meta[9] = 1
  meta.writeUInt32LE(raw.length, 12)
  meta.writeUInt32LE(payload.length, 16)
  sha(raw).copy(meta, 20)
  alter?.(meta)
  createHash('sha256').update(meta.subarray(0, 52)).update(payload).digest().copy(meta, 52)
  return Buffer.concat([meta, payload])
}
function reject(bytes: Buffer, code: string) {
  writeFileSync(join(dir, 'damaged.aurz'), bytes)
  const result = run('restore', 'damaged.aurz', 'never.aur')
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('[' + code + ']')
  expect(result.stderr).not.toContain(dir)
  expect(readdirSync(dir)).not.toContain('never.aur')
  expect(readdirSync(dir).filter((s) => s.startsWith('.aur-transfer-'))).toEqual([])
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'loie-transfer-'))
  mkdirSync(join(dir, 'scripts'))
  mkdirSync(join(dir, 'packages/characters/dist'), { recursive: true })
  copyFileSync(join(root, tool), join(dir, tool))
  writeFileSync(join(dir, 'package.json'), '{"type":"module","private":true}')
  // Compile the original reader in this private fixture even on a clean checkout.
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      "import {build,stop} from 'esbuild';try {await build({entryPoints:['packages/characters/src/index.ts'],outfile:process.argv[1],platform:'node',bundle:true,format:'esm'})}finally{await stop()}",
      join(dir, 'packages/characters/dist/index.js'),
    ],
    { cwd: root, timeout: 15000 },
  )
  writeFileSync(join(dir, 'input.aur'), sample(1))
}, 20000)
afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true })
})

it.each([1, 2, 3, 4, 5] as const)('restores the exact v%i bytes without changing the original', (v) => {
  const bytes = sample(v)
  const input = 'copy' + v + '.aur'
  const zipped = 'copy' + v + '.aurz'
  const restored = '还原' + v + '.aur'
  writeFileSync(join(dir, input), bytes)
  const packed = run('pack', input, zipped)
  expect(packed.status, packed.stderr).toBe(0)
  expect(JSON.parse(packed.stdout)).toMatchObject({
    experimental: true,
    originalBytes: bytes.length,
    container: v,
  })
  const transfer = readFileSync(join(dir, zipped))
  expect(transfer.subarray(0, 8).toString()).toBe('AURZXFER')
  expect(transfer.readUInt32LE(8)).toBe(257)
  expect(transfer.readUInt32LE(12)).toBe(bytes.length)
  expect(transfer.readUInt32LE(16)).toBe(transfer.length - header)
  expect(transfer.subarray(20, 52)).toEqual(sha(bytes))
  expect(inflateRawSync(transfer.subarray(header))).toEqual(bytes)
  expect(() => decodeCharacterPack(transfer)).toThrow()
  const output = run('restore', zipped, restored)
  expect(output.status, output.stderr).toBe(0)
  expect(readFileSync(join(dir, input))).toEqual(bytes)
  expect(readFileSync(join(dir, restored))).toEqual(bytes)
  if (process.platform !== 'win32') expect(statSync(join(dir, restored)).mode & 0o077).toBe(0)
})

it('requests a reader rebuild before a stale v5 codec can publish either file', () => {
  const reader = join(dir, 'packages/characters/dist/index.js')
  const original = readFileSync(reader)
  const raw = sample(5)
  writeFileSync(join(dir, 'newest.aur'), raw)
  try {
    writeFileSync(
      reader,
      'export const AMBIENT_HEADER_BYTES = 752; export function decodeCharacterPack(){}',
    )
    expect(run('pack', 'newest.aur', 'never.aurz').stderr).toContain('[READER]')
    expect(readdirSync(dir)).not.toContain('never.aurz')
    reject(envelope(raw), 'READER')
  } finally {
    writeFileSync(reader, original)
  }
})

it('rejects unsupported magic, versions, flags, lengths and both integrity failures', () => {
  const raw = sample(1)
  const wire = envelope(raw)
  reject(wire.subarray(0, header - 1), 'LENGTH')
  reject(wire.subarray(0, -1), 'LENGTH')
  reject(Buffer.concat([wire, Buffer.of(0)]), 'LENGTH')
  for (const i of [0, 8, 9, 10, 11]) {
    const malformed = Buffer.from(wire)
    malformed[i] ^= 1
    reject(malformed, 'FORMAT')
  }
  for (const i of [52, header, wire.length - 1]) {
    const damaged = Buffer.from(wire)
    damaged[i] ^= 1
    reject(damaged, 'CHECKSUM')
  }
  reject(
    envelope(raw, undefined, (meta) => {
      meta[20] ^= 1
    }),
    'DIGEST',
  )
  reject(
    envelope(raw, undefined, (meta) => meta.writeUInt32LE(raw.length + 1, 12)),
    'LENGTH',
  )
})

it('bounds both lengths and rejects trailing, concatenated, truncated and oversized expansion', () => {
  const raw = sample(1)
  const body = deflateRawSync(raw)
  reject(envelope(raw, Buffer.concat([body, Buffer.of(0)])), 'TRAILING')
  reject(envelope(raw, Buffer.concat([body, body])), 'TRAILING')
  reject(envelope(raw, body.subarray(0, -1)), 'DEFLATE')
  reject(envelope(raw, deflateRawSync(Buffer.alloc(1024 * 1024))), 'DEFLATE')
  for (const offset of [12, 16])
    for (const length of [0, 0xffffffff])
      reject(
        envelope(raw, body, (meta) => meta.writeUInt32LE(length, offset)),
        'SIZE',
      )
  reject(
    envelope(raw, body, (meta) => meta.writeUInt32LE(MAX_PACK_BYTES + 1, 12)),
    'SIZE',
  )
})

it('runs the original decoder even with a valid outer digest and checks raw inputs before packing', () => {
  const damaged = sample(2)
  damaged[damaged.length - 1] ^= 1
  reject(envelope(damaged), 'PACK')
  reject(envelope(envelope(sample(1))), 'PACK')
  const unsupported = sample(5)
  unsupported[7] = 6
  reject(envelope(unsupported), 'PACK')
  writeFileSync(join(dir, 'bad.aur'), damaged)
  expect(run('pack', 'bad.aur', 'never.aurz').stderr).toContain('[PACK]')
  for (const file of ['bad.aur', 'bad.aurz']) {
    const isRaw = file === 'bad.aur'
    writeFileSync(join(dir, file), '')
    truncateSync(join(dir, file), MAX_PACK_BYTES + (isRaw ? 1 : 65536 + header + 1))
    const result = run(isRaw ? 'pack' : 'restore', file, isRaw ? 'never.aurz' : 'never.aur')
    expect(result.stderr).toContain('[SIZE]')
  }
  expect(readdirSync(dir).filter((s) => s.startsWith('never'))).toEqual([])
})

it('does not expose a partial file when a write fails after the first bytes', () => {
  const injection = `
    import fs from 'node:fs'
    import { syncBuiltinESMExports } from 'node:module'
    const write = fs.writeFileSync
    fs.writeFileSync = (fd, data, ...rest) => {
      if (typeof fd !== 'number') return write(fd, data, ...rest)
      fs.writeSync(fd, data.subarray(0, 12))
      throw new Error('Injected disk failure after short write')
    }
    syncBuiltinESMExports()
    process.argv = [process.execPath, 'transfer', 'pack', 'input.aur', 'interrupted.aurz']
    await import('./scripts/character-transfer.mjs')
  `
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', injection], {
    cwd: dir,
    encoding: 'utf8',
    timeout: 7000,
  })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('[IO]')
  expect(
    readdirSync(dir).filter((s) => s.startsWith('.aur-transfer-') || s === 'interrupted.aurz'),
  ).toEqual([])
  expect(readFileSync(join(dir, 'input.aur'))).toEqual(sample(1))
})

it('rejects a changed input and never names the destination', () => {
  const original = join(dir, 'changing.aur')
  writeFileSync(original, sample(1))
  const injection = `
    import fs from 'node:fs'
    import { syncBuiltinESMExports } from 'node:module'
    const read = fs.readSync
    fs.readSync = (...args) => {
      const count = read(...args)
      if (args[1]?.subarray(0,7).toString() === 'AURPACK')
        fs.appendFileSync('changing.aur','!')
      return count
    }
    syncBuiltinESMExports()
    process.argv = [process.execPath, 'transfer', 'pack', 'changing.aur', 'mutated.aurz']
    await import('./scripts/character-transfer.mjs')
  `
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', injection], {
    cwd: dir,
    encoding: 'utf8',
    timeout: 7000,
  })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('[INPUT]')
  expect(readFileSync(original).length).toBe(sample(1).length + 1)
  expect(readdirSync(dir)).not.toContain('mutated.aurz')
})

it('requires explicit local paths and preserves existing destinations, even for simultaneous writers', async () => {
  const help = run('--help')
  expect(help.status).toBe(0)
  expect(help.stdout).toContain('实验')
  expect(help.stdout).toContain('experimental')
  for (const args of [
    ['pack', 'input.aur', 'never.aur'],
    ['pack', 'input.aur', '../never.aurz'],
    ['pack', 'input.aur', 'https://invalid.example/never.aurz'],
    ['pack', 'file://input.aur', 'never.aurz'],
    ['restore', 'input.aur', 'never.aur'],
    ['pack', 'input.aur', 'never.aurz', '--force'],
    ['restore', '../input.aurz', 'never.aur'],
  ])
    expect(run(...args).status).toBe(1)
  const write = () =>
    new Promise<number | null>((resolve, reject) => {
      const child = spawn(process.execPath, [tool, 'pack', 'input.aur', 'same.aurz'], {
        cwd: dir,
        stdio: 'ignore',
        timeout: 7000,
      })
      child.once('error', reject).once('close', resolve)
    })
  expect((await Promise.all([write(), write()])).sort()).toEqual([0, 1])
  writeFileSync(join(dir, 'existing.aur'), 'keep')
  expect(run('restore', 'same.aurz', 'existing.aur').stderr).toContain('[EXISTS]')
  expect(readFileSync(join(dir, 'existing.aur'), 'utf8')).toBe('keep')
  expect(readdirSync(dir).filter((s) => s.startsWith('.aur-transfer-'))).toEqual([])
}, 15000)

it.skipIf(process.platform === 'win32')('rejects symlink inputs, outputs and parent directories', () => {
  const real = join(dir, 'real')
  mkdirSync(real)
  writeFileSync(join(real, 'input.aur'), sample(1))
  symlinkSync(real, join(dir, 'alias'), 'dir')
  symlinkSync(join(dir, 'input.aur'), join(dir, 'alias.aur'))
  symlinkSync(join(real, 'output.aurz'), join(dir, 'alias.aurz'))
  for (const [input, output] of [
    ['alias.aur', 'out.aurz'],
    ['alias/input.aur', 'out.aurz'],
    ['input.aur', 'alias/out.aurz'],
    ['input.aur', 'alias.aurz'],
  ])
    expect(run('pack', input, output).status).toBe(1)
  expect(readdirSync(real)).toEqual(['input.aur'])
  expect(readdirSync(dir)).not.toContain('out.aurz')
})
