// Bundle the same installed public entries as the starter, without a site,
// module server or arbitrary HTML from a role file.
import { build } from 'esbuild'
import { join } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function writePreview(source, stage, enhanced) {
  const html = await readFile(join(stage, 'index.html'), 'utf8')
  const result = await build({
    entryPoints: [join(source, enhanced ? 'with-packs.tsx' : 'main.tsx')],
    tsconfig: join(source, 'tsconfig.json'),
    bundle: true,
    write: false,
    metafile: true,
    minify: true,
    legalComments: 'eof',
    platform: 'browser',
    target: 'es2022',
    format: 'iife',
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' },
    // Neither fixed preview mounts the built-in companion. A custom pack
    // supplies validated pixels. Keep the eight lazy poses out of these
    // single files while retaining them in the installable library.
    plugins: [
      {
        name: 'starter-custom-portraits-only',
        setup(builder) {
          builder.onResolve({ filter: /^\.\/loie\/[a-z]+\.webp$/ }, (args) =>
            args.kind === 'url-token' ? { path: 'data:,', external: true } : undefined,
          )
        },
      },
    ],
    supported: { 'inline-script': true, 'inline-style': true },
    outdir: stage,
    loader: { '.webp': 'dataurl' },
  })
  const inputs = Object.keys(result.metafile.inputs).map((p) => p.replaceAll('\\', '/'))
  assert(!inputs.some((p) => /^(?:site|packages\/[^/]+\/src)\//.test(p)), 'Use only public packages')
  assert.equal(
    inputs.some((p) => p.includes('/wardrobe/dist/')),
    enhanced,
  )
  const js = result.outputFiles.find((file) => file.path.endsWith('.js'))?.text
  const css = result.outputFiles.find((file) => file.path.endsWith('.css'))?.text
  assert.ok(js && css)
  assert.equal(result.outputFiles.length, 2)
  assert.ok(!/<\/script/i.test(js), 'Inline JavaScript contains a closing HTML tag')
  assert.ok(!/<\/style|@import\s/i.test(css), 'The inline styles are incomplete')
  const output = html
    .replace('</head>', () => '<style>' + css + '</style></head>')
    .replace('<script type="module" src="./main.tsx"></script>', () => '<script>' + js + '</script>')
  assert.ok(output.includes('<script>') && output.includes('<style>'))
  await writeFile(join(stage, 'preview.html'), output)
}
