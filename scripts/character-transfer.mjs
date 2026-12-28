#!/usr/bin/env node
// A local transfer copy of one verified file. Nothing inside the
// envelope can specify a name, a path, a command or a network resource.
import { createHash, randomUUID } from 'node:crypto'
import {
  closeSync,
  constants,
  fstatSync,
  fsyncSync,
  linkSync,
  lstatSync,
  openSync,
  readlinkSync,
  readSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, extname, join, parse, resolve, sep } from 'node:path'
import { deflateRawSync, inflateRawSync } from 'node:zlib'

const usage = `单包实验传输副本 / Single-pack experimental transfer copy
  node scripts/character-transfer.mjs pack input.aur copy.aurz
  node scripts/character-transfer.mjs restore copy.aurz restored.aur

先执行 npm run build:lib。支持容器 1–5。只读一个本地文件，输出目录须已存在。请使用新文件名。
保留原件。浏览器只导入还原后的 .aur。校验摘要不能证明来源或许可。
Run npm run build:lib first. Use a local v1–v5 input, an existing directory and a new output name.
Keep the original. Only import restored .aur files. A checksum cannot verify authorship or rights.`

const diagnostics = {
  USAGE: usage,
  READER: '请先构建原角色包读取器。 / Build the pack reader with npm run build:lib first.',
  PATH: '请指定正确扩展名的本地文件，避开链接和上级目录。 / Use a local file with the right extension and no links or parent traversal.',
  INPUT: '输入不是普通文件或读取时已改变。 / The input is not a regular file or changed during the read.',
  EXISTS: '目标已存在，请使用新文件名。 / The destination exists. Choose a new name.',
  IO: '检查本机目录、读写权限、空间和硬链接支持。 / Check directories, permissions, disk space and hard link support.',
  FORMAT: '实验封装标记、版本或算法无效。 / Unsupported experimental header, version or codec.',
  SIZE: '文件或声明长度超出限制。 / File or declared size is outside the allowed range.',
  LENGTH: '文件长度与声明不符。 / Actual and declared lengths differ.',
  CHECKSUM: '传输副本校验失败。 / The transfer checksum failed.',
  DEFLATE: '压缩流损坏、被截断或超过长度限制。 / Invalid, truncated or oversized deflate stream.',
  TRAILING: '压缩流结束后有多余内容。 / Unexpected bytes after the deflate stream.',
  DIGEST: '还原结果与原始摘要不符。 / Restored bytes do not match the original digest.',
  PACK: '角色包未通过 v1–v5 读取器检查。 / The v1–v5 reader rejected the pack.',
}
class TransferError extends Error {}
function check(valid, code) {
  if (!valid) throw new TransferError(code)
}

const MAGIC = Buffer.from('AURZXFER')
const HEADER = 84
const RAW_LIMIT = 16 * 1024 * 1024
// Incompressible data may grow slightly. The decoded limit never changes.
const BODY_LIMIT = RAW_LIMIT + 64 * 1024
const digest = (bytes) => createHash('sha256').update(bytes).digest()
const checksum = (header, payload) =>
  createHash('sha256').update(header.subarray(0, 52)).update(payload).digest()

function wrap(raw) {
  const body = deflateRawSync(raw, { level: 6, maxOutputLength: BODY_LIMIT })
  const header = Buffer.alloc(HEADER)
  MAGIC.copy(header)
  header[8] = 1 // envelope version
  header[9] = 1 // one raw deflate stream, no dictionary
  header.writeUInt32LE(raw.length, 12)
  header.writeUInt32LE(body.length, 16)
  digest(raw).copy(header, 20)
  checksum(header, body).copy(header, 52)
  return Buffer.concat([header, body])
}

function unwrap(bytes) {
  check(bytes.length >= HEADER, 'LENGTH')
  check(
    bytes.subarray(0, 8).equals(MAGIC) &&
      bytes[8] === 1 &&
      bytes[9] === 1 &&
      bytes.readUInt16LE(10) === 0,
    'FORMAT',
  )
  const length = bytes.readUInt32LE(12)
  const compressed = bytes.readUInt32LE(16)
  check(length > 0 && length <= RAW_LIMIT && compressed > 0 && compressed <= BODY_LIMIT, 'SIZE')
  check(bytes.length === HEADER + compressed, 'LENGTH')
  const body = bytes.subarray(HEADER)
  check(checksum(bytes, body).equals(bytes.subarray(52, HEADER)), 'CHECKSUM')
  let result
  try {
    // Use the default Z_FINISH to reject truncation. A valid prefix alone
    // is enough for inflateRawSync, so check exactly how much it consumed.
    result = inflateRawSync(body, { info: true, maxOutputLength: length })
  } catch {
    throw new TransferError('DEFLATE')
  }
  check(result.engine.bytesWritten === compressed, 'TRAILING')
  check(result.buffer.length === length, 'LENGTH')
  check(digest(result.buffer).equals(bytes.subarray(20, 52)), 'DIGEST')
  return result.buffer
}

// Both paths come only from the caller. Walk existing parents locally so
// an intermediate symlink cannot redirect a read or a write to another tree.
function localFile(name, extension) {
  const windows = process.platform === 'win32'
  const body = windows ? name.replace(/^[a-z]:[\\/]/i, '') : name
  check(
    name &&
      !name.startsWith('-') &&
      !/^[\\/]{2}/.test(name) &&
      !body.includes(':') &&
      !/\p{C}/u.test(name) &&
      (windows || !name.includes('\\')) &&
      !name.split(/[\\/]/).includes('..') &&
      extname(name) === extension &&
      !/[\\/]$/.test(name),
    'PATH',
  )
  const full = resolve(name)
  const parent = dirname(full)
  let path = parse(parent).root
  for (const part of parent.slice(path.length).split(sep).filter(Boolean)) {
    path = join(path, part)
    const stat = lstatSync(path)
    // macOS aliases its local temporary roots /var and /tmp to /private.
    if (
      process.platform === 'darwin' &&
      stat.isSymbolicLink() &&
      ['/var', '/tmp'].includes(path) &&
      resolve('/', readlinkSync(path)) === '/private' + path
    )
      path = '/private' + path
    else check(stat.isDirectory(), 'PATH')
  }
  return join(path, basename(full))
}

function readBounded(path, limit) {
  const before = lstatSync(path, { bigint: true })
  check(before.isFile(), 'INPUT')
  check(before.size > 0 && before.size <= limit, 'SIZE')
  const fd = openSync(
    path,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0),
  )
  const unchanged = () => {
    const stat = fstatSync(fd, { bigint: true })
    check(
      stat.isFile() &&
        stat.dev === before.dev &&
        stat.ino === before.ino &&
        stat.size === before.size &&
        stat.mtimeNs === before.mtimeNs &&
        stat.ctimeNs === before.ctimeNs,
      'INPUT',
    )
  }
  try {
    unchanged()
    const bytes = Buffer.alloc(Number(before.size))
    for (let offset = 0; offset < bytes.length;) {
      const count = readSync(fd, bytes, offset, bytes.length - offset, offset)
      check(count > 0, 'INPUT')
      offset += count
    }
    unchanged()
    return bytes
  } finally {
    closeSync(fd)
  }
}

function publish(path, bytes) {
  // Linking a complete file in the same directory publishes the name
  // atomically and fails if a competing writer won. A rename can overwrite.
  const tmp = join(dirname(path), '.aur-transfer-' + randomUUID())
  const fd = openSync(tmp, 'wx', 0o600)
  try {
    try {
      writeFileSync(fd, bytes)
      fsyncSync(fd)
    } finally {
      closeSync(fd)
    }
    linkSync(tmp, path)
  } finally {
    unlinkSync(tmp)
  }
}

async function main(argv) {
  const [operation, source, destination] = argv
  if (argv.length === 1 && ['--help', '-h'].includes(operation)) return console.log(usage)
  check(argv.length === 3 && ['pack', 'restore'].includes(operation), 'USAGE')
  const packing = operation === 'pack'
  const input = localFile(source, packing ? '.aur' : '.aurz')
  const output = localFile(destination, packing ? '.aurz' : '.aur')
  const reader = await import('../packages/characters/dist/index.js').catch(() => {
    throw new TransferError('READER')
  })
  const bytes = readBounded(input, packing ? RAW_LIMIT : BODY_LIMIT + HEADER)
  const raw = packing ? bytes : unwrap(bytes)
  check([1, 2, 3, 4, 5].includes(raw[7]), 'PACK')
  // Distinguish an outdated local build from a rejected file.
  if (raw[7] === 5) check(reader.AMBIENT_HEADER_BYTES === 896, 'READER')
  try {
    reader.decodeCharacterPack(raw)
  } catch {
    throw new TransferError('PACK')
  }
  const transfer = packing ? wrap(raw) : bytes
  publish(output, packing ? transfer : raw)
  console.log(
    JSON.stringify({
      experimental: true,
      operation,
      container: raw[7],
      originalBytes: raw.length,
      transferBytes: transfer.length,
    }),
  )
}

try {
  await main(process.argv.slice(2))
} catch (error) {
  const code = error instanceof TransferError ? error.message : error.code === 'EEXIST' ? 'EXISTS' : 'IO'
  console.error('[' + code + '] ' + diagnostics[code])
  process.exitCode = 1
}
