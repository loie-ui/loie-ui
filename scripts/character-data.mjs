/**
 * Local author tool. Package only validated bytes and fixed documentation.
 * Usage: node scripts/character-data.mjs <input.aur> artifacts/<name>
 */
import { execFileSync } from 'node:child_process'
import { constants } from 'node:fs'
import { link, lstat, mkdir, mkdtemp, open, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)))
const names = ['NOTICE.md', 'README.md', 'character.aur', 'package.json']
const usage = 'Usage: node scripts/character-data.mjs <input.aur> artifacts/<name>'

async function directory(requested) {
  let base = resolve(requested)
  const parts = []
  // Resolve aliases above the project (e.g. macOS /var -> /private/var)
  // without ever following a user-selected link below the project.
  while (dirname(base) !== base && basename(base) !== 'artifacts') {
    parts.unshift(basename(base))
    base = dirname(base)
  }
  if (
    basename(base) !== 'artifacts' ||
    requested.split(/[\\/]/).includes('..') ||
    (await realpath(dirname(base))) !== root ||
    parts.some((part) => !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(part))
  )
    throw new Error('Output must be artifacts or a named subdirectory inside it')
  let path = root
  // Verify every ancestor before creating children. A link inside artifacts
  // must not redirect writes into a different project or an existing home.
  for (const part of ['artifacts', ...parts]) {
    path = join(path, part)
    try {
      await mkdir(path, { mode: 0o700 })
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
    }
    if (!(await lstat(path)).isDirectory() || (await realpath(path)) !== path)
      throw new Error('Output must not include symlinks')
  }
  return path
}

async function readBounded(path, limit) {
  const initial = await lstat(path)
  if (!initial.isFile() || initial.size > limit || !initial.size)
    throw new Error('Expected a bounded regular file, not a link or directory')
  const file = await open(
    path,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0),
  )
  try {
    const stat = await file.stat()
    if (
      !stat.isFile() ||
      stat.size !== initial.size ||
      stat.dev !== initial.dev ||
      stat.ino !== initial.ino
    )
      throw new Error('File changed during preflight')
    const bytes = Buffer.alloc(stat.size)
    for (let i = 0; i < bytes.length;) {
      const { bytesRead } = await file.read(bytes, i, bytes.length - i, i)
      if (!bytesRead) throw new Error('File truncated during preflight')
      i += bytesRead
    }
    const final = await file.stat()
    if (final.size !== stat.size || final.mtimeMs !== stat.mtimeMs)
      throw new Error('File changed during preflight')
    return bytes
  } finally {
    await file.close()
  }
}

async function packageFile(input, output) {
  if (!input || !output || extname(input) !== '.aur' || process.argv.length !== 4) throw new Error(usage)
  const { decodeCharacterPack, fingerprintCharacterPack, MAX_PACK_BYTES } =
    await import('../packages/characters/dist/index.js')
  const bytes = await readBounded(resolve(input), MAX_PACK_BYTES)
  const { manifest, warnings } = decodeCharacterPack(bytes)
  const digest = await fingerprintCharacterPack(bytes)
  const id = manifest.publisher + '--' + manifest.id
  const name = '@loie-ui/local-' + id
  const filename = 'loie-ui-local-' + id + '-' + manifest.version + '.tgz'
  const out = await directory(output)
  const stage = await mkdtemp(join(out, '.character-data-'))
  try {
    const src = join(stage, 'source')
    await mkdir(src, { mode: 0o700 })
    const config = {
      name,
      version: manifest.version,
      private: true,
      license: 'UNLICENSED',
      files: ['character.aur', 'NOTICE.md', 'README.md'],
      exports: { './character.aur': './character.aur' },
      aurelia: { sha256: digest },
    }
    // Do not interpolate untrusted names, author prose or paths into docs.
    const readme = [
      '# ' + name,
      '',
      '本地角色数据。请先核对发行来源。通过宿主读取 character.aur 的原始字节，并交给 @loie-ui/characters 的 decodeCharacterPack。',
      '无需执行此包。浏览器用户可直接使用相同的 .aur 文件。',
      '',
      'Local character data. Verify the source before installation. Resolve the ./character.aur subpath and pass its bytes to decodeCharacterPack from @loie-ui/characters.',
      'The standalone .aur file is identical. No executable entry point is provided.',
      '',
    ].join('\n')
    const notice = [
      '# 本地评估 / Local evaluation',
      '',
      '此包装未授予额外许可。作品许可由作者声明，须另行核实。文件指纹只用于核对内容。',
      'This wrapper grants no additional rights. Check the author’s declared license separately. A file digest does not authenticate the publisher.',
      '',
      'Declared asset license · ' + manifest.license,
      'SHA-256 · ' + digest,
      '',
    ].join('\n')
    for (const [file, data] of [
      ['package.json', JSON.stringify(config, null, 2) + '\n'],
      ['README.md', readme],
      ['NOTICE.md', notice],
      ['character.aur', bytes],
    ])
      await writeFile(join(src, file), data, { flag: 'wx', mode: 0o600 })

    const npm = process.env.npm_execpath
    const args = [
      'pack',
      '--offline',
      '--ignore-scripts',
      '--json',
      '--workspaces=false',
      '--pack-destination',
      '..',
    ]
    const [report] = JSON.parse(
      execFileSync(npm ? process.execPath : 'npm', npm ? [npm, ...args] : args, {
        cwd: src,
        encoding: 'utf8',
        timeout: 60000,
        stdio: ['ignore', 'pipe', 'pipe'],
        shell: !npm && process.platform === 'win32',
      }),
    )
    const contents = report.files.map((file) => file.path).sort()
    if (
      report.name !== name ||
      report.version !== manifest.version ||
      report.filename !== filename ||
      JSON.stringify(contents) !== JSON.stringify(names)
    )
      throw new Error('Unexpected data package contents')
    const packaged = join(stage, filename)
    const destination = join(out, filename)
    if ((await realpath(out)) !== out) throw new Error('Output path changed during packaging')
    // Same-filesystem link is atomic and cannot replace an existing destination.
    // Reruns are idempotent only when the complete archive is identical.
    try {
      await link(packaged, destination)
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
      const fresh = await readFile(packaged)
      const old = await readBounded(destination, fresh.length)
      if (!fresh.equals(old)) throw new Error('Another archive exists for this identity and version')
    }
    console.log(
      JSON.stringify({
        name,
        version: manifest.version,
        filename,
        files: contents,
        sha256: digest,
        warnings,
      }),
    )
  } finally {
    await rm(stage, { recursive: true, force: true })
  }
}

try {
  await packageFile(process.argv[2], process.argv[3])
} catch (e) {
  const error =
    e.name === 'CharacterPackError'
      ? [e.code, e.field, e.message].join(' · ')
      : e.code === 'ERR_MODULE_NOT_FOUND'
        ? 'Build the library with npm run build:lib first'
        : e.code
          ? 'File or npm error (' + e.code + ')'
          : e.message
  console.error(error)
  process.exitCode = 1
}
