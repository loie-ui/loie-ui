// Build into a new private folder. The public offline directory is not
// read, reused or modified. Only an inert, bounded data block is inserted.
import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, mkdir, open, readFile, rm, writeFile } from 'node:fs/promises'
import { offlineShell } from './offline-shell.mjs'
import { extname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { decodeCharacterPack, MAX_PACK_BYTES } from '../packages/characters/dist/index.js'
import { offlineEntries, offlineLimit } from './directory-budget.mjs'

const { values, positionals } = parseArgs({
  options: {
    zh: { type: 'string' },
    en: { type: 'string' },
    name: { type: 'string', default: 'personal' },
  },
  allowPositionals: true,
})
if (positionals.length !== 1 || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(values.name))
  throw Error(
    'npm run preview:personal -- /path/to/companion.aur [--name personal] [--zh 名称 --en Label]',
  )
const path = resolve(positionals[0])
const stats = await lstat(path)
if (
  !stats.isFile() ||
  stats.nlink !== 1 ||
  extname(path).toLowerCase() !== '.aur' ||
  stats.size < 32 ||
  stats.size > MAX_PACK_BYTES
)
  throw Error('Expected one regular .aur file up to 16 MiB')
const entries = JSON.parse(await readFile('site/wardrobe/releases.json', 'utf8'))
const total = offlineEntries(entries.entries).reduce((n, row) => n + row.bytes, stats.size)
if (total > offlineLimit) throw Error('Combined local preview exceeds the 16 MiB offline budget')
// Check the opened object and cap reads even if a file changes between
// selection and reading. Do not follow a substituted link when supported.
const file = await open(
  path,
  constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0),
)
const content = Buffer.alloc(stats.size)
try {
  const stable = async () => {
    const now = await file.stat()
    if (
      !now.isFile() ||
      now.dev !== stats.dev ||
      now.ino !== stats.ino ||
      now.nlink !== 1 ||
      now.size !== stats.size ||
      now.mtimeMs !== stats.mtimeMs ||
      now.ctimeMs !== stats.ctimeMs
    )
      throw Error('Input changed. Choose a stable .aur file.')
  }
  await stable()
  let at = 0
  while (at < content.length) {
    const chunk = await file.read(content, at, content.length - at, at)
    if (!chunk.bytesRead) throw Error('Input ended before the expected size')
    at += chunk.bytesRead
  }
  await stable()
} finally {
  await file.close()
}
const { manifest } = decodeCharacterPack(content)
const fingerprint = createHash('sha256').update(content).digest('hex')
if (entries.revoked.includes(fingerprint)) throw Error('This file has been withdrawn')
const label = (value) => {
  if (!value.trim() || value.length > 72 || /[<>\p{C}]/u.test(value))
    throw Error('Choose a short plain text label')
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
}
const mark = '<script src="./app.js"></script>'
const tag =
  '<script id="loie-local-pack" type="application/octet-stream" data-fingerprint="' +
  fingerprint +
  '" data-size="' +
  content.length +
  '" data-zh="' +
  label(values.zh ?? manifest.name[0]) +
  '" data-en="' +
  label(values.en ?? manifest.name[1]) +
  '">' +
  content.toString('base64') +
  '</script>'
const base = 'artifacts/personal-previews'
await mkdir(base, { recursive: true, mode: 0o700 })
const project = base + '/' + values.name
try {
  await mkdir(project, { mode: 0o700 })
} catch (e) {
  if (e.code === 'EEXIST') throw Error('Preview already exists. Choose another --name to keep it intact.')
  throw e
}
const output = project + '/index.html'
try {
  const source = await offlineShell(project, entries.entries)
  if (!source.includes(mark) || source.includes('loie-local-pack'))
    throw Error('Expected the offline site template')
  await writeFile(
    output,
    source.replace(mark, () => tag + '\n    ' + mark),
    { flag: 'wx', mode: 0o600 },
  )
} catch (e) {
  // Only remove the incomplete directory exclusively created by this run.
  await rm(project, { recursive: true, force: true })
  throw e
}
console.log(
  JSON.stringify({
    output,
    key: manifest.publisher + '/' + manifest.id,
    version: manifest.version,
    license: manifest.license,
    fingerprint,
    size: content.length,
    offlineBytes: total,
    published: false,
  }),
)
