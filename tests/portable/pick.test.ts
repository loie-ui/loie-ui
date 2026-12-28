// @vitest-environment node
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  linkSync,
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
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, afterAll, it, expect } from 'vitest'
import { encodeCharacterPack, MAX_PACK_BYTES } from '../../packages/characters/src/index'

const root = fileURLToPath(new URL('../../', import.meta.url))
const tool = 'scripts/character-pick.mjs'
let dir: string
let counter = 0
const sha = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')
function sample(
  publisher = 'studio',
  id = 'paper',
  name = ['纸鹤', 'Paper Crane'] as [string, string],
  radiusPx = 10,
  license:
    | 'private-preview'
    | 'MIT'
    | 'CC0-1.0'
    | 'CC-BY-4.0'
    | 'CC-BY-NC-SA-4.0'
    | 'LicenseRef-Loie-Art-1.0' = 'private-preview',
) {
  const colors = (bg: string, text: string) => ({
    bg,
    surface: bg,
    soft: bg,
    text,
    muted: text,
    focus: text,
    primary: text,
    'on-primary': bg,
    line: text,
    gold: text,
    accent: text,
    success: text,
    danger: text,
  })
  const light = colors('#FFFFFF', '#111111')
  const data = encodeCharacterPack({
    manifest: {
      format: 'aurelia.character',
      schema: { major: 1, minor: 0 },
      publisher,
      id,
      name,
      author: 'Test Studio',
      license,
      version: '1.0.0',
      required: ['palette.v1'],
      optional: [],
      appearance: { light, dark: colors('#111111', '#FFFFFF'), motif: 'leaf', radiusPx },
    },
    assets: {},
  })
  return {
    data,
    entry: {
      name,
      key: publisher + '/' + id,
      version: '1.0.0',
      fingerprint: sha(data),
      bytes: data.length,
      hasPet: false,
      summary: ['纯色', 'Palette only'],
      swatches: [light.primary, light.soft, light.gold],
    },
  }
}
function catalog(samples = [sample()], revoked: string[] = [], builtIn = false) {
  const folder = join(dir, builtIn ? 'site/wardrobe' : 'snapshot-' + ++counter)
  const packs = join(builtIn ? join(dir, 'site/public') : folder, 'character-packs')
  const index = join(folder, 'releases.json')
  const records = { entries: samples.map((v) => v.entry), revoked }
  mkdirSync(folder, { recursive: true })
  mkdirSync(packs, { recursive: true })
  for (const { data, entry } of samples) writeFileSync(join(packs, entry.fingerprint + '.aur'), data)
  function save(text = JSON.stringify(records)) {
    writeFileSync(index, text)
    return ['--catalog', folder, '--sha256', sha(text)]
  }
  return {
    folder,
    packs,
    index,
    records,
    save,
    args: save(),
    file: join(packs, records.entries[0].fingerprint + '.aur'),
  }
}
function run(...args: string[]) {
  return spawnSync(process.execPath, [tool, ...args], { cwd: dir, encoding: 'utf8', timeout: 10000 })
}
function success(...args: string[]) {
  const child = run(...args)
  expect(child.status, child.stderr).toBe(0)
  return JSON.parse(child.stdout)
}
function reject(code: string, ...args: string[]) {
  const child = run(...args)
  expect(child.status, child.stdout).toBe(1)
  expect(child.stdout).toBe('')
  expect(child.stderr).not.toContain(dir)
  const result = JSON.parse(child.stderr)
  expect(result).toMatchObject({ status: 'error', code, installed: false })
  expect(readdirSync(dir).filter((v) => v === 'never.aur' || v.startsWith('.character-pick-'))).toEqual(
    [],
  )
  return result
}
const blocked = sample('blocked')
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'loie-pick-'))
  mkdirSync(join(dir, 'scripts'))
  mkdirSync(join(dir, 'packages/characters/dist'), { recursive: true })
  writeFileSync(join(dir, 'package.json'), '{"type":"module","private":true}')
  copyFileSync(join(root, tool), join(dir, tool))
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      "import {build,stop} from 'esbuild';try{await build({entryPoints:['packages/characters/src/index.ts'],bundle:true,platform:'node',format:'esm',outfile:process.argv[1]})}finally{await stop()}",
      join(dir, 'packages/characters/dist/index.js'),
    ],
    { cwd: root, timeout: 15000 },
  )
  catalog([sample()], [blocked.entry.fingerprint], true)
}, 20000)
afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true })
})

it('checks a data-only sibling repository, including an empty Git checkout', () => {
  const repo = join(dir, 'sibling')
  const root = join(repo, 'catalog')
  const payloads = join(root, 'character-packs')
  const index = join(root, 'releases.json')
  const save = (works: unknown[]) =>
    writeFileSync(join(repo, 'credits.json'), JSON.stringify({ schemaVersion: 1, works }))
  const update = (entries: unknown[]) => writeFileSync(index, JSON.stringify({ entries, revoked: [] }))
  mkdirSync(root, { recursive: true })
  save([])
  update([])
  const empty = success('--check-catalog', repo)
  expect(empty).toMatchObject({ status: 'checked', entries: 0, published: false, rightsReview: 'manual' })
  reject('NOT_FOUND', 'studio/paper', '--catalog', root, '--sha256', empty.catalogSha256)
  mkdirSync(payloads)
  const { entry, data } = sample('studio', 'blue', ['蓝调', 'Blue'], 10, 'CC-BY-4.0')
  const credit = {
    key: entry.key,
    version: entry.version,
    fingerprint: entry.fingerprint,
    license: 'CC-BY-4.0',
    author: 'Test Studio',
    source: 'Synthetic fixture',
    attribution: 'Test Studio',
  }
  update([entry])
  writeFileSync(join(payloads, entry.fingerprint + '.aur'), data)
  reject('CREDIT', '--check-catalog', repo)
  save([{ ...credit, author: 'Someone else' }])
  reject('CREDIT', '--check-catalog', repo)
  save([credit])
  const valid = success('--check-catalog', repo)
  expect(valid.entries).toBe(1)
  for (const name of ['Blue', '蓝调', 'studio/blue']) {
    expect(success(name, '--catalog', root, '--sha256', valid.catalogSha256)).toMatchObject({
      status: 'preview',
      key: entry.key,
    })
  }
  reject('PIN', 'Blue', '--catalog', root, '--sha256', empty.catalogSha256)
  writeFileSync(join(payloads, 'extra.txt'), 'extra')
  reject('CONTENTS', '--check-catalog', repo)
  rmSync(join(payloads), { recursive: true })
  // A source palette is software data. It never belongs in the NC directory.
  const palette = sample('studio', 'sea', ['海蓝', 'Ocean'], 10, 'MIT')
  mkdirSync(payloads)
  update([palette.entry])
  save([{ ...credit, key: palette.entry.key, fingerprint: palette.entry.fingerprint, license: 'MIT' }])
  writeFileSync(join(payloads, palette.entry.fingerprint + '.aur'), palette.data)
  expect(success('--check-catalog', repo)).toMatchObject({ entries: 1, published: false })
  reject('LICENSE', '--check-noncommercial', repo)
  rmSync(payloads, { recursive: true })
  // Exercise the other permitted declarations with synthetic material.
  const free = sample('studio', 'plain', ['底色', 'Plain'], 10, 'CC0-1.0')
  const freeCredit = {
    ...credit,
    key: free.entry.key,
    fingerprint: free.entry.fingerprint,
    license: 'CC0-1.0',
  }
  mkdirSync(payloads)
  update([entry, free.entry])
  writeFileSync(join(payloads, free.entry.fingerprint + '.aur'), free.data)
  writeFileSync(join(payloads, entry.fingerprint + '.aur'), data)
  save([credit, credit])
  reject('CREDIT', '--check-catalog', repo)
  save([freeCredit, credit])
  reject('LICENSE', '--check-noncommercial', repo)
  const mixed = success('--check-catalog', repo)
  expect(mixed).toMatchObject({ entries: 2, rightsReview: 'manual', published: false })
  const output = join(dir, 'requested.aur')
  success('studio/plain', '--catalog', root, '--sha256', mixed.catalogSha256, '--out', output)
  expect(readFileSync(output).equals(free.data)).toBe(true)
  rmSync(payloads, { recursive: true })
  for (const license of ['private-preview', 'CC-BY-NC-SA-4.0', 'LicenseRef-Loie-Art-1.0'] as const) {
    const pack = sample('studio', 'blue', ['蓝调', 'Blue'], 10, license)
    update([pack.entry])
    save([{ ...credit, fingerprint: pack.entry.fingerprint, license }])
    mkdirSync(payloads)
    writeFileSync(join(payloads, pack.entry.fingerprint + '.aur'), pack.data)
    reject('LICENSE', '--check-catalog', repo)
    if (license === 'CC-BY-NC-SA-4.0') {
      expect(success('--check-noncommercial', repo)).toMatchObject({ entries: 1, published: false })
    } else reject('LICENSE', '--check-noncommercial', repo)
    rmSync(payloads, { recursive: true })
  }
})

it('previews by name or stable identity, and copies precisely one requested file on explicit output', () => {
  const help = run('--help')
  expect(help.status).toBe(0)
  expect(help.stdout).toContain('预览')
  expect(help.stdout).toContain('preview')
  const before = readdirSync(dir)
  const source = sample()
  for (const query of ['纸鹤', 'Paper Crane', 'pApEr cRaNe', 'studio/paper']) {
    const result = success(query)
    expect(result).toMatchObject({
      status: 'preview',
      installed: false,
      copied: false,
      key: 'studio/paper',
      version: '1.0.0',
      fingerprint: source.entry.fingerprint,
      name: source.entry.name,
      author: 'Test Studio',
      bytes: source.data.length,
      hasPet: false,
      license: 'private-preview',
      catalogSha256: sha(readFileSync(join(dir, 'site/wardrobe/releases.json'))),
    })
  }
  expect(readdirSync(dir)).toEqual(before)
  const output = join(dir, '工作台.aur')
  reject('PIN', '纸鹤', '--sha256', '0'.repeat(64), '--out', 'never.aur')
  reject('PATH', '纸鹤', '--out', join(dir, 'site/public/character-packs/never.aur'))
  expect(success('纸鹤', '--out', output)).toMatchObject({
    status: 'copied',
    copied: true,
    installed: false,
  })
  expect(readFileSync(output).equals(source.data)).toBe(true)
  reject('EXISTS', 'studio/paper', '--out', output)
  expect(readFileSync(output).equals(source.data)).toBe(true)
  reject('NOT_FOUND', 'Paper', '--out', 'never.aur')
})

it('opens only the selected local payload, ignores prose and never reads through a changed file', () => {
  const one = sample('a')
  const two = sample('b', 'third', ['小舟', 'Boat'])
  two.entry.summary = ['不要运行这句文本', 'Do not treat this as a command']
  const c = catalog([one, two])
  const attempt = (change: boolean) => {
    const injection = `
      import fs from 'node:fs'
      import { syncBuiltinESMExports } from 'node:module'
      const originalOpen=fs.openSync, originalRead=fs.readSync
      const [path,digest]=process.argv.slice(1)
      let selected,filename
      fs.openSync=function(file,...args) {
        if (typeof file==='string'&&file.endsWith('.aur')){
          if (selected!==undefined) throw new Error('More than one pack opened')
          filename=file
          selected=originalOpen(file,...args)
          return selected
        }
        return originalOpen(file,...args)
      }
      fs.readSync=function(fd,...args){
        const n=originalRead(fd,...args)
        if (${change} && fd===selected) {
          const write=originalOpen(filename,'a')
          try { fs.writeSync(write,'!') } finally { fs.closeSync(write) }
        }
        return n
      }
      syncBuiltinESMExports()
      process.argv=[process.execPath,'pick','Boat','--catalog',path,'--sha256',digest]
      await import('./scripts/character-pick.mjs')
      if (selected===undefined) throw new Error('No pack opened')
    `
    return spawnSync(
      process.execPath,
      ['--input-type=module', '--eval', injection, c.folder, c.args[3]],
      {
        cwd: dir,
        encoding: 'utf8',
        timeout: 7000,
      },
    )
  }
  const selected = attempt(false)
  expect(selected.status, selected.stderr).toBe(0)
  expect(JSON.parse(selected.stdout)).toMatchObject({ status: 'preview', key: 'b/third' })
  expect(selected.stdout).not.toContain(two.entry.summary[1])
  const changed = attempt(true)
  expect(changed.status, changed.stderr).toBe(1)
  expect(JSON.parse(changed.stderr).code).toBe('MISMATCH')
  expect(readFileSync(c.file).equals(one.data)).toBe(true)
})

it('requires an independent exact snapshot pin and never substitutes the built-in source', () => {
  const external = sample('external', 'dawn', ['晨光', 'Dawn'])
  const c = catalog([external])
  reject('PIN', '晨光', '--catalog', c.folder)
  reject('PIN', '晨光', '--catalog', c.folder, '--sha256', 'invalid')
  reject('PIN', '晨光', '--catalog', c.folder, '--sha256', '0'.repeat(64))
  reject('NOT_FOUND', '纸鹤', ...c.args)
  const selected = success('Dawn', ...c.args, '--out', 'dawn.aur')
  expect(selected).toMatchObject({ key: 'external/dawn', status: 'copied', catalogSha256: c.args[3] })
  expect(readFileSync(join(dir, 'dawn.aur')).equals(external.data)).toBe(true)
  c.save(JSON.stringify(c.records) + '\n')
  reject('PIN', 'external/dawn', ...c.args, '--out', 'never.aur')
})

it('disambiguates names by identity and rejects duplicate identities, revocations or silent substitution', () => {
  const a = sample('a'),
    b = sample('b')
  const c = catalog([a, b])
  const error = reject('AMBIGUOUS', '纸鹤', ...c.args, '--out', 'never.aur')
  expect(error.matches).toEqual([
    { key: 'a/paper', version: '1.0.0' },
    { key: 'b/paper', version: '1.0.0' },
  ])
  expect(success('b/paper', ...c.args).fingerprint).toBe(b.entry.fingerprint)
  reject('CATALOG', 'a/paper', ...catalog([a, a]).args)
  reject('REVOKED', 'a/paper', ...catalog([a], [a.entry.fingerprint]).args)
  reject('REVOKED', 'blocked/paper', ...catalog([blocked]).args)
  reject(
    'VERSION_CONFLICT',
    'studio/paper',
    ...catalog([sample('studio', 'paper', ['纸鹤', 'Paper Crane'], 11)]).args,
  )
})

it('checks the selected digest and contents against every advertised pack field', () => {
  const c = catalog()
  const bytes = readFileSync(c.file)
  const original = { ...c.records.entries[0] }
  for (const patch of [
    { key: 'other/paper' },
    { version: '1.0.1' },
    { name: ['新名称', 'Paper Crane'] as [string, string] },
    { bytes: original.bytes + 1 },
    { hasPet: true },
    { swatches: ['#101010', '#111111', '#111111'] },
  ]) {
    c.records.entries[0] = { ...original, ...patch }
    reject('MISMATCH', 'Paper Crane', ...c.save(), '--out', 'never.aur')
  }
  c.records.entries[0] = original
  c.save()
  bytes[bytes.length - 1] ^= 1
  writeFileSync(c.file, bytes)
  reject('MISMATCH', '纸鹤', ...c.args, '--out', 'never.aur')
  const damaged = sample('broken')
  damaged.data[damaged.data.length - 1] ^= 1
  damaged.entry.fingerprint = sha(damaged.data)
  reject('PACK', '纸鹤', ...catalog([damaged]).args, '--out', 'never.aur')
})

it('rejects ambiguous JSON, executable or path fields, and limits input before reading', () => {
  const c = catalog()
  const entry = c.records.entries[0]
  for (const patch of [
    { url: 'https://example.invalid' },
    { file: '../../other.aur' },
    { key: '../local' },
    { key: 'constructor/paper' },
    { version: '01.0.0' },
    { name: ['a', '\u202e'] },
    { fingerprint: '../source' },
    { bytes: MAX_PACK_BYTES + 1 },
    { hasPet: 1 },
  ])
    reject(
      'CATALOG',
      '纸鹤',
      ...c.save(JSON.stringify({ entries: [{ ...entry, ...patch }], revoked: [] })),
      '--out',
      'never.aur',
    )
  const data = JSON.stringify(c.records)
  for (const text of [
    data.replace('"revoked"', String.raw`"revo\u006bed":[],"revoked"`),
    data.replace('"key"', '"key":"other/id","key"'),
    data.replace('"bytes":' + entry.bytes, '"bytes":' + entry.bytes + '.00000000000001'),
    JSON.stringify({ entries: Array(65).fill(entry), revoked: [] }),
    JSON.stringify({ entries: [entry], revoked: ['f'.repeat(64), 'f'.repeat(64)] }),
    '{"__proto__":{},"entries":[],"revoked":[]}',
  ])
    reject('CATALOG', '纸鹤', ...c.save(text))
  truncateSync(c.index, 128 * 1024 + 1)
  reject('SIZE', '纸鹤', ...c.args)
  c.save()
  truncateSync(c.file, MAX_PACK_BYTES + 1)
  reject('SIZE', '纸鹤', ...c.args)
})

it('refuses extra files or archives, network paths, new files in the source, and duplicate flags', () => {
  const c = catalog()
  for (const path of ['installer.mjs', 'archive.zip', 'readme.md']) {
    const x = join(path.endsWith('zip') ? c.packs : c.folder, path)
    writeFileSync(x, 'throw new Error("not a pack")')
    reject('CONTENTS', '纸鹤', ...c.args)
    rmSync(x)
  }
  for (const path of ['https://invalid.example', '//server/catalog', 'file:///tmp', '../other'])
    reject('PATH', '纸鹤', '--catalog', path, '--sha256', '0'.repeat(64))
  for (const path of [
    join(c.folder, 'danger.aur'),
    join(c.packs, 'danger.aur'),
    'out.aurz',
    '../out.aur',
    'http://server/t.aur',
  ])
    reject('PATH', '纸鹤', ...c.args, '--out', path)
  reject('USAGE', '纸鹤', '--out', 'a.aur', '--out', 'b.aur')
  reject('USAGE', '纸鹤', '--force')
  reject('QUERY', '../../local.aur')
})

it.skipIf(process.platform === 'win32')('rejects links in a snapshot or its destination', () => {
  const c = catalog()
  const real = join(dir, 'target')
  mkdirSync(real)
  const output = join(dir, 'alias')
  symlinkSync(real, output, 'dir')
  reject('PATH', '纸鹤', '--out', join(output, 'picked.aur'))
  expect(readdirSync(real)).toEqual([])
  const alias = join(dir, 'alias-source')
  symlinkSync(c.folder, alias, 'dir')
  reject('PATH', '纸鹤', '--catalog', alias, '--sha256', c.args[3])
  const copy = join(real, 'record.aur')
  copyFileSync(c.file, copy)
  rmSync(c.file)
  symlinkSync(copy, c.file)
  reject('CONTENTS', '纸鹤', ...c.args)
  rmSync(c.file)
  linkSync(copy, c.file)
  reject('CONTENTS', '纸鹤', ...c.args)
})

it('does not overwrite a concurrent copy', async () => {
  const copy = () =>
    new Promise<number | null>((resolve, reject) => {
      const proc = spawn(process.execPath, [tool, '纸鹤', '--out', 'race.aur'], {
        cwd: dir,
        stdio: 'ignore',
        timeout: 7000,
      })
      proc.once('error', reject).once('close', resolve)
    })
  expect((await Promise.all([copy(), copy()])).sort()).toEqual([0, 1])
  expect(readFileSync(join(dir, 'race.aur')).equals(sample().data)).toBe(true)
  expect(readdirSync(dir).filter((v) => v.startsWith('.character-pick-'))).toEqual([])
})
