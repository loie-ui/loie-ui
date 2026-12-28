import { build } from 'esbuild'
import { cp, mkdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { offlineEntries } from './directory-budget.mjs'

// Embed only downloadable first-party sources. Keep the offline catalog
// separate and never enumerate a user's personal preview or pack directory.
async function downloads() {
  const manifest = JSON.parse(await readFile('site/public/templates/manifest.json', 'utf8'))
  const names = new Set([
    'ai/SKILL.md',
    'ai/context.json',
    'ai/manifest.json',
    'ai/charts.md',
    'ai/examples/pack-switcher.tsx',
    'ai/examples/stream-and-choose.tsx',
    'ai/examples/remote-table.tsx',
    'ai/examples/remote-table.css',
    'templates/manifest.json',
    'templates/read-chat-stream.ts',
    'templates/remote-table.tsx',
    'templates/remote-table.css',
  ])
  for (const { files } of manifest.entries)
    for (const path of files) {
      if (!/^(?:personal\/)?[a-zA-Z0-9-]+\.(?:tsx?|css)$/.test(path))
        throw Error('Unexpected download path')
      names.add('templates/' + path)
    }
  const files = Object.create(null)
  for (const name of names) {
    const data = await readFile('site/public/' + name)
    files['./' + name] = gzipSync(data, { level: 9 }).toString('base64')
  }
  return files
}

// Always build from the current reviewed registry. Personal and public
// previews never copy from each other's output directories.
export async function offlineShell(out, entries) {
  await mkdir(out, { recursive: true })
  const previews = Object.create(null)
  for (const { fingerprint, bytes } of offlineEntries(entries)) {
    if (!/^[0-9a-f]{64}$/.test(fingerprint)) throw new Error('Invalid file reference')
    const data = await readFile('site/public/character-packs/' + fingerprint + '.aur')
    if (data.length !== bytes || createHash('sha256').update(data).digest('hex') !== fingerprint)
      throw new Error('Directory changed')
    previews[fingerprint] = data.toString('base64')
  }
  await cp('site/public', out, {
    recursive: true,
    filter: (source) => !source.replaceAll('\\', '/').endsWith('/character-packs'),
  })
  await build({
    entryPoints: ['site/main.tsx'],
    // Standalone examples have their own installable tsconfig. The offline site
    // must always use one copy of the UI library and its React theme context.
    tsconfig: 'tsconfig.json',
    outfile: out + '/app.js',
    bundle: true,
    minify: true,
    jsx: 'automatic',
    loader: { '.png': 'dataurl', '.webp': 'dataurl' },
    target: 'es2022',
    format: 'iife',
    legalComments: 'eof',
    define: {
      'process.env.NODE_ENV': '"production"',
      __AU_OFFLINE_RELEASES__: JSON.stringify(previews),
      __LOIE_LOCAL_DOWNLOADS__: JSON.stringify(await downloads()),
    },
  })
  const html = await readFile('site/index.html', 'utf8')

  return html
    .replace('</head>', '<link rel="stylesheet" href="./app.css"></head>')
    .replace('<script type="module" src="/main.tsx"></script>', '<script src="./app.js"></script>')
}
