#!/usr/bin/env node
// Read only the requested release. A local catalog supplies fixed data fields,
// never a file path, a module name, an installation hook or a URL.
import { createHash, randomUUID } from 'node:crypto'
import {
  closeSync,
  constants,
  fstatSync,
  fsyncSync,
  linkSync,
  lstatSync,
  openSync,
  opendirSync,
  readlinkSync,
  readSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, extname, join, parse, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const usage = `本地角色包查找 / Local character pack lookup
  node scripts/character-pick.mjs <中文名|English name|publisher/id>
    [--catalog <local-folder> --sha256 <releases.json SHA-256>] [--out <new.aur>]
  node scripts/character-pick.mjs --check-catalog <packs-repository>
  node scripts/character-pick.mjs --check-noncommercial <noncommercial-directory>

默认只输出 JSON 预览。--out 仅复制已核对的单个文件，不安装或应用。
外部目录须使用维护者独立确认的清单摘要。重名时改用 publisher/id。
The default JSON preview makes no changes. --out copies one file without installing it.
Use an independently trusted index digest for a local catalog. Resolve duplicate names by publisher/id.
--check-catalog validates a local release directory and its attribution records. It never publishes.
Build the reader first with npm run build:lib.`

const errors = {
  CREDIT: ['来源或署名记录缺失或不一致。', 'Missing or inconsistent attribution record.'],
  LICENSE: [
    '该作品的许可或指纹与所选目录不匹配。',
    'The license or fingerprint does not match this catalog.',
  ],
  USAGE: ['请核对参数，运行 --help 查看用法。', 'Check the arguments. Run --help for usage.'],
  READER: ['请先执行 npm run build:lib 构建读取器。', 'Build the reader with npm run build:lib first.'],
  QUERY: ['请输入完整显示名或 publisher/id。', 'Use an exact display name or publisher/id.'],
  PIN: [
    '缺少可信的目录摘要或清单已变化，停止读取。',
    'A trusted digest is missing or the catalog changed. Check the pinned SHA-256.',
  ],
  PATH: [
    '只允许指定本地目录和目录外的新 .aur 文件。请避开路径跳转和符号链接。',
    'Choose a local folder and a new .aur outside it. Avoid parent traversal and symlinks.',
  ],
  CONTENTS: [
    '目录缺少登记文件或有额外文件、链接或特殊文件。',
    'The snapshot contains missing, extra, linked or non-regular files.',
  ],
  CATALOG: ['清单格式、条目或字段未通过校验。', 'Invalid catalog structure, entry or field.'],
  SIZE: ['文件为空或超过大小限制。', 'A file is empty or too large.'],
  REVOKED: [
    '目录中包含已撤销的版本，请使用更新后的目录。',
    'A listed version was revoked. Request an updated snapshot.',
  ],
  VERSION_CONFLICT: [
    '与内置目录的同一身份和版本对应的内容不同。',
    'The built-in catalog has different content for this identity and version.',
  ],
  NOT_FOUND: ['所选目录没有这个角色包。', 'No matching pack in the selected catalog.'],
  AMBIGUOUS: [
    '存在同名记录，请用 publisher/id 重试。',
    'Multiple releases match. Retry with publisher/id.',
  ],
  MISMATCH: [
    '文件与清单不一致或读取时发生变化，请重新核对来源。',
    'The file changed or does not match its entry. Verify the source.',
  ],
  PACK: ['角色包未通过原读取器检查。', 'The existing reader rejected this pack.'],
  EXISTS: ['目标已存在，请使用新文件名。', 'The destination exists. Choose a new name.'],
  IO: [
    '请检查本地目录、文件权限和硬链接支持。',
    'Check local directories, permissions and hard link support.',
  ],
}
class PickError extends Error {
  constructor(code, matches) {
    super(code)
    this.matches = matches
  }
}
function check(condition, code) {
  if (!condition) throw new PickError(code)
}

const root = fileURLToPath(new URL('../', import.meta.url))
const indexLimit = 128 * 1024
const packLimit = 16 * 1024 * 1024
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const fingerprint = (v) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v)
const key = (v) =>
  typeof v === 'string' &&
  v.split('/').length === 2 &&
  v
    .split('/')
    .every(
      (part) =>
        part.length <= 48 &&
        !['constructor', 'prototype'].includes(part) &&
        /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(part),
    )
const name = (s) =>
  typeof s === 'string' &&
  s.trim() === s &&
  [...s].length <= 36 &&
  !/[\p{C}\p{Default_Ignorable_Code_Point}]/u.test(s) &&
  /^[\p{L}\p{N}][\p{L}\p{M}\p{N} '’·、_-]*$/u.test(s.normalize('NFKC'))
const normalized = (s) => s.normalize('NFKC').toLowerCase()
const list = (v, n, accept) => Array.isArray(v) && v.length === n && v.every(accept)
const fields = (v, required, extra = []) =>
  v !== null &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  required.every((k) => Object.hasOwn(v, k)) &&
  Object.keys(v).every((k) => required.includes(k) || extra.includes(k))

function argumentsForPick() {
  let args
  try {
    args = parseArgs({
      args: process.argv.slice(2),
      allowPositionals: true,
      tokens: true,
      options: {
        catalog: { type: 'string' },
        sha256: { type: 'string' },
        out: { type: 'string' },
      },
    })
  } catch {
    throw new PickError('USAGE')
  }
  const flags = args.tokens.filter((t) => t.kind === 'option').map((t) => t.name)
  check(args.positionals.length === 1 && flags.length === new Set(flags).size, 'USAGE')
  const [query] = args.positionals
  check(key(query) || name(query), 'QUERY')
  const { catalog, sha256, out } = args.values
  if (catalog !== undefined || sha256 !== undefined) check(fingerprint(sha256), 'PIN')
  return { query, catalog, sha256, out }
}

function localPath(value) {
  const windows = process.platform === 'win32'
  const body = windows ? value.replace(/^[a-z]:[\\/]/i, '') : value
  check(
    value &&
      !/^[\\/]{2}/.test(value) &&
      !body.includes(':') &&
      !/\p{C}/u.test(value) &&
      (windows || !value.includes('\\')) &&
      !value.split(/[\\/]/).includes('..'),
    'PATH',
  )
  return resolve(value)
}
// Check every ancestor before accessing the caller's folder. Also compare
// device/inode so a case alias cannot route output back into a source tree.
function directory(full, excluded = []) {
  let path = parse(full).root
  for (const part of full.slice(path.length).split(sep).filter(Boolean)) {
    path = join(path, part)
    let stat = lstatSync(path, { bigint: true })
    if (
      process.platform === 'darwin' &&
      stat.isSymbolicLink() &&
      ['/var', '/tmp'].includes(path) &&
      resolve('/', readlinkSync(path)) === '/private' + path
    ) {
      path = '/private' + path
      stat = lstatSync(path, { bigint: true })
    }
    check(stat.isDirectory() && !excluded.some((s) => s.dev === stat.dev && s.ino === stat.ino), 'PATH')
  }
  return path
}
function exactContents(path, allowed) {
  const expected = new Set(allowed)
  const dir = opendirSync(path)
  try {
    for (let entry; (entry = dir.readSync());) {
      check(
        expected.delete(entry.name) &&
          (entry.name === 'character-packs' ? entry.isDirectory() : entry.isFile()),
        'CONTENTS',
      )
    }
    check(!expected.size, 'CONTENTS')
  } finally {
    dir.closeSync()
  }
}
function regular(path, limit) {
  const stat = lstatSync(path, { bigint: true })
  check(stat.isFile() && stat.nlink === 1n, 'CONTENTS')
  check(stat.size > 0 && stat.size <= limit, 'SIZE')
  return stat
}
function readChecked(path, stat) {
  const fd = openSync(
    path,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0),
  )
  function unchanged(now) {
    check(
      now.isFile() &&
        now.nlink === 1n &&
        now.ino === stat.ino &&
        now.dev === stat.dev &&
        now.size === stat.size &&
        now.ctimeNs === stat.ctimeNs &&
        now.mtimeNs === stat.mtimeNs,
      'MISMATCH',
    )
  }
  try {
    unchanged(fstatSync(fd, { bigint: true }))
    const data = Buffer.alloc(Number(stat.size))
    for (let i = 0; i < data.length;) {
      const count = readSync(fd, data, i, data.length - i, i)
      check(count > 0, 'MISMATCH')
      i += count
    }
    unchanged(fstatSync(fd, { bigint: true }))
    unchanged(lstatSync(path, { bigint: true }))
    return data
  } finally {
    closeSync(fd)
  }
}

function plainJSON(bytes, code) {
  let text, value
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    value = JSON.parse(text)
  } catch {
    throw new PickError(code)
  }
  // These shallow schemas allow only strings, booleans and bounded integers.
  // Comparing their canonical forms also rejects duplicate object properties.
  const canonical = text.replace(/"(?:[^"\\]|\\.)*"|[ \t\n\r]+/g, (token) =>
    token[0] === '"' ? JSON.stringify(JSON.parse(token)) : '',
  )
  check(canonical === JSON.stringify(value), code)
  return value
}
function parseIndex(bytes) {
  const index = plainJSON(bytes, 'CATALOG')
  check(
    fields(index, ['entries', 'revoked']) &&
      Array.isArray(index.entries) &&
      index.entries.length <= 64 &&
      Array.isArray(index.revoked) &&
      index.revoked.length <= 256 &&
      index.revoked.every(fingerprint),
    'CATALOG',
  )
  const revoked = new Set(index.revoked)
  const identities = new Set(),
    digests = new Set()
  check(revoked.size === index.revoked.length, 'CATALOG')
  for (const entry of index.entries) {
    check(
      fields(
        entry,
        ['key', 'version', 'bytes', 'fingerprint', 'name', 'summary', 'hasPet', 'swatches'],
        ['offline'],
      ) &&
        key(entry.key) &&
        typeof entry.version === 'string' &&
        /^(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2}$/.test(entry.version) &&
        Number.isSafeInteger(entry.bytes) &&
        entry.bytes > 0 &&
        entry.bytes <= packLimit &&
        fingerprint(entry.fingerprint) &&
        list(entry.name, 2, name) &&
        list(
          entry.summary,
          2,
          (s) => typeof s === 'string' && s.trim() && s.length <= 96 && !/[<>\p{C}]/u.test(s),
        ) &&
        list(entry.swatches, 3, (s) => typeof s === 'string' && /^#[A-Fa-f0-9]{6}$/.test(s)) &&
        typeof entry.hasPet === 'boolean' &&
        (!Object.hasOwn(entry, 'offline') || typeof entry.offline === 'boolean') &&
        !identities.has(entry.key) &&
        !digests.has(entry.fingerprint),
      'CATALOG',
    )
    check(!revoked.has(entry.fingerprint), 'REVOKED')
    identities.add(entry.key)
    digests.add(entry.fingerprint)
  }
  return { entries: index.entries, revoked }
}

function snapshot(folder, pin) {
  const path = join(folder, 'releases.json')
  const bytes = readChecked(path, regular(path, indexLimit))
  const catalogSha256 = sha(bytes)
  if (pin !== undefined) check(catalogSha256 === pin, 'PIN')
  return { ...parseIndex(bytes), catalogSha256 }
}

function publish(destination, data, protectedDirs) {
  check(extname(destination) === '.aur' && !/[\\/]$/.test(destination), 'PATH')
  const file = localPath(destination)
  const dir = directory(
    dirname(file),
    protectedDirs.map((s) => lstatSync(s, { bigint: true })),
  )
  const stage = join(dir, '.character-pick-' + randomUUID())
  const fd = openSync(stage, 'wx', 0o600)
  try {
    try {
      writeFileSync(fd, data)
      fsyncSync(fd)
    } finally {
      closeSync(fd)
    }
    linkSync(stage, join(dir, basename(file)))
  } finally {
    unlinkSync(stage)
  }
}

const fileName = (entry) => entry.fingerprint + '.aur'
async function decodeEntry(packs, entry, stat) {
  const data = readChecked(join(packs, fileName(entry)), stat)
  check(sha(data) === entry.fingerprint, 'MISMATCH')
  const { decodeCharacterPack } = await import('../packages/characters/dist/index.js').catch(() => {
    throw new PickError('READER')
  })
  let decoded
  try {
    decoded = decodeCharacterPack(data)
  } catch {
    throw new PickError('PACK')
  }
  const { manifest, assets, motion, warnings } = decoded
  const colors = manifest.appearance.light
  check(
    entry.key === manifest.publisher + '/' + manifest.id &&
      entry.version === manifest.version &&
      entry.name.every((s, i) => s === manifest.name[i]) &&
      entry.hasPet === !!assets.chibi &&
      entry.swatches.every((s, i) => s === [colors.primary, colors.soft, colors.gold][i]),
    'MISMATCH',
  )
  return { data, manifest, assets, motion, warnings }
}

// Git does not preserve an empty directory. A zero-entry catalog may omit
// that folder. Never treat a missing nonempty collection as an empty one.
function catalogFolder(folder, registry, external) {
  const target = join(folder, 'character-packs')
  const present = lstatSync(target, { throwIfNoEntry: false })
  const empty = !registry.entries.length && !present
  if (external) exactContents(folder, empty ? ['releases.json'] : ['releases.json', 'character-packs'])
  return empty ? undefined : directory(target)
}

// Trust only the two published first-party files under this limited license.
// A matching display name, publisher or license string alone is insufficient.
const firstPartyArt = new Set([
  'fc8e8348ca8ba64ff7cc1b7c50cc40a924bba140dbe465ab45782b957586a88c',
  '725fde3e31e7eba45919cf42449c49b1bfca411a2324dab05d4ef032ddf02c17',
])

async function checkCatalog(value, noncommercial = false) {
  const repo = directory(localPath(value))
  const catalog = directory(join(repo, 'catalog'))
  const registry = snapshot(catalog)
  const packs = catalogFolder(catalog, registry, true)
  if (packs) exactContents(packs, registry.entries.map(fileName))
  const file = join(repo, 'credits.json')
  const credits = plainJSON(readChecked(file, regular(file, indexLimit)), 'CREDIT')
  check(
    fields(credits, ['schemaVersion', 'works']) &&
      credits.schemaVersion === 1 &&
      Array.isArray(credits.works) &&
      credits.works.length === registry.entries.length,
    'CREDIT',
  )
  const usable = (s) => typeof s === 'string' && s.trim() && s.length <= 512 && !/[<>\p{C}]/u.test(s)
  for (const entry of registry.entries) {
    const stat = regular(join(packs, fileName(entry)), packLimit)
    check(stat.size === BigInt(entry.bytes), 'MISMATCH')
    const { manifest } = await decodeEntry(packs, entry, stat)
    // A separate directory prevents accidental inclusion of NC art in the default set.
    const allow = noncommercial
      ? manifest.license === 'CC-BY-NC-SA-4.0'
      : (manifest.license === 'MIT' && !entry.hasPet) ||
        ['CC0-1.0', 'CC-BY-4.0'].includes(manifest.license) ||
        (manifest.license === 'LicenseRef-Loie-Art-1.0' && firstPartyArt.has(entry.fingerprint))
    check(allow, 'LICENSE')
    const record = credits.works.find((item) => item?.fingerprint === entry.fingerprint)
    check(
      fields(record, ['key', 'version', 'fingerprint', 'author', 'source', 'license', 'attribution']) &&
        record.key === entry.key &&
        record.version === entry.version &&
        record.author === manifest.author &&
        record.license === manifest.license &&
        usable(record.source) &&
        usable(record.attribution),
      'CREDIT',
    )
  }
  return {
    status: 'checked',
    entries: registry.entries.length,
    revoked: registry.revoked.size,
    catalogSha256: registry.catalogSha256,
    rightsReview: 'manual',
    published: false,
  }
}

async function pick() {
  const { query, catalog, sha256, out } = argumentsForPick()
  const builtin = directory(join(root, 'site/wardrobe'))
  const host = snapshot(builtin, catalog === undefined ? sha256 : undefined)
  const builtInPacks = catalogFolder(directory(join(root, 'site/public')), host, false)
  let registry = host,
    packs = builtInPacks
  const protectedDirs = builtInPacks ? [builtin, builtInPacks] : [builtin]
  if (catalog !== undefined) {
    const folder = directory(localPath(catalog))
    registry = snapshot(folder, sha256)
    packs = catalogFolder(folder, registry, true)
    protectedDirs.push(folder)
    for (const entry of registry.entries) {
      check(!host.revoked.has(entry.fingerprint), 'REVOKED')
      const known = host.entries.find((v) => v.key === entry.key && v.version === entry.version)
      check(!known || known.fingerprint === entry.fingerprint, 'VERSION_CONFLICT')
    }
  }
  check(packs, 'NOT_FOUND')
  exactContents(packs, registry.entries.map(fileName))
  const stats = new Map()
  for (const entry of registry.entries) {
    const stat = regular(join(packs, fileName(entry)), packLimit)
    check(stat.size === BigInt(entry.bytes), 'MISMATCH')
    stats.set(entry.key, stat)
  }
  const matches = registry.entries.filter(
    (entry) => entry.key === query || entry.name.some((s) => normalized(s) === normalized(query)),
  )
  check(matches.length, 'NOT_FOUND')
  if (matches.length > 1)
    throw new PickError(
      'AMBIGUOUS',
      matches.map(({ key, version }) => ({ key, version })),
    )
  const [entry] = matches
  const { data, manifest, assets, motion, warnings } = await decodeEntry(
    packs,
    entry,
    stats.get(entry.key),
  )
  const copied = out !== undefined
  if (copied) publish(out, data, protectedDirs)
  return {
    status: copied ? 'copied' : 'preview',
    installed: false,
    copied,
    source: catalog === undefined ? 'builtin' : 'local',
    catalogSha256: registry.catalogSha256,
    key: entry.key,
    version: manifest.version,
    name: manifest.name,
    bytes: data.length,
    fingerprint: entry.fingerprint,
    author: manifest.author,
    license: manifest.license,
    hasPet: !!assets.chibi,
    hasMotion: !!motion,
    required: manifest.required,
    warnings,
  }
}

try {
  if (process.argv.length === 3 && ['--help', '-h'].includes(process.argv[2])) console.log(usage)
  else if (process.argv.length === 4 && process.argv[2] === '--check-catalog')
    console.log(JSON.stringify(await checkCatalog(process.argv[3])))
  else if (process.argv.length === 4 && process.argv[2] === '--check-noncommercial')
    console.log(JSON.stringify(await checkCatalog(process.argv[3], true)))
  else console.log(JSON.stringify(await pick()))
} catch (error) {
  const code = error instanceof PickError ? error.message : error.code === 'EEXIST' ? 'EXISTS' : 'IO'
  const [zh, en] = errors[code]
  console.error(
    JSON.stringify({
      status: 'error',
      installed: false,
      copied: false,
      code,
      zh,
      en,
      matches: error.matches,
    }),
  )
  process.exitCode = 1
}
