/**
 * A local, offline host for a trusted creator folder. Validate before building.
 * Keep the executable preview next to pack/, never in the data-only folder.
 */
import { build, stop } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { join, resolve, relative, isAbsolute, dirname } from 'node:path'
import { readFile, realpath, rename, rm, mkdtemp, writeFile, lstat } from 'node:fs/promises'

const root = fileURLToPath(new URL('../', import.meta.url))
const [, , folder, option, credit] = process.argv
if (
  !folder ||
  (option !== undefined && (option !== '--author' || !credit || process.argv.length !== 5))
) {
  throw new Error(
    'Usage: node scripts/character-preview.mjs artifacts/<sample> [--author "Artist credit"]',
  )
}
// Credits are supplied by the trusted local creator. Rendering them as React
// text keeps this offline preview independent of package URLs and metadata.
if (
  credit &&
  (credit !== credit.trim() ||
    [...credit].length > 64 ||
    /[\p{C}\p{Default_Ignorable_Code_Point}]/u.test(credit))
) {
  throw new Error('Use a plain author credit of at most 64 visible characters')
}
const project = resolve(root, folder)
const target = await realpath(project)
const rel = relative(await realpath(join(root, 'artifacts')), target)
if (!rel || rel.startsWith('..') || isAbsolute(rel) || (await lstat(project)).isSymbolicLink())
  throw new Error('Use a dedicated sample folder inside artifacts/')
const pack = join(target, 'pack')
const check = join(root, 'skills/aurelia-character/scripts/check.mjs')
const report = JSON.parse(
  execFileSync(process.execPath, [check, pack], { encoding: 'utf8', timeout: 30000 }),
)
if (report.status !== 'complete' || report.scope !== 'trusted-local') throw new Error('Incomplete source')
const read = async (name) => JSON.parse(await readFile(join(pack, name + '.json'), 'utf8'))
const card = await read('card')
const theme = await read('theme')
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; script-src 'self' file:; img-src 'self' file: data:; style-src 'self' file: 'unsafe-inline'; connect-src 'none'; form-action 'none'; object-src 'none'">
<title>Loie UI · Character card</title>
<link rel="stylesheet" href="./character.css">
</head>
<body><main id="root"></main><script defer src="./character.js"></script></body>
</html>`
const source = join(root, 'site/character-studio/index.tsx')
const staging = await mkdtemp(join(target, '.preview-'))
try {
  await build({
    absWorkingDir: dirname(source),
    entryPoints: [source],
    outfile: join(staging, 'character.js'),
    bundle: true,
    platform: 'browser',
    loader: { '.webp': 'dataurl' },
    format: 'iife',
    jsx: 'automatic',
    minify: true,
    target: 'es2022',
    define: {
      __AURELIA_CARD__: JSON.stringify(card),
      __AURELIA_CREDIT__: JSON.stringify(credit ?? ''),
      __AURELIA_THEME__: JSON.stringify(theme),
      'process.env.NODE_ENV': '"production"',
    },
    // Test the actual package exports and compiled CSS, outside the site's Vite aliases.
    tsconfigRaw: { compilerOptions: { jsx: 'react-jsx', paths: {} } },
    legalComments: 'inline',
  })
  await writeFile(join(staging, 'index.html'), html)
  for (const file of ['character.js', 'character.css', 'index.html']) {
    await rename(join(staging, file), join(target, file))
  }
  console.log('Local character preview', report.id, report.version, join(target, 'index.html'))
} finally {
  await stop()
  await rm(staging, { recursive: true, force: true })
}
