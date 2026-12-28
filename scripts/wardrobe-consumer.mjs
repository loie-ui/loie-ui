// Run after packing the current workspace. --browser checks offline and loopback consumers.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, lstat, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, stop } from 'esbuild'

const args = process.argv.slice(2)
assert.ok(!args.length || (args.length === 1 && args[0] === '--browser'), 'Expected [--browser]')
const root = fileURLToPath(new URL('../', import.meta.url))
const archives = resolve(root, process.env.AURELIA_PACK_DIR || 'artifacts')
const json = async (file) => JSON.parse(await readFile(file, 'utf8'))
const lock = (await json(join(root, 'package-lock.json'))).packages
const version = (name) => lock['node_modules/' + name].version
const legacy = process.env.AURELIA_REACT_MAJOR === '18'
const dependencies = {
  react: legacy ? '18.2.0' : version('react'),
  'react-dom': legacy ? '18.2.0' : version('react-dom'),
  '@types/react': legacy ? '18' : version('@types/react'),
  '@types/react-dom': legacy ? '18' : version('@types/react-dom'),
  typescript: version('typescript'),
}
function npm(cwd, ...command) {
  const cli = process.env.npm_execpath
  const flags = ['--offline', '--ignore-scripts', '--workspaces=false', '--no-audit', '--no-fund']
  return execFileSync(cli ? process.execPath : 'npm', [...(cli ? [cli] : []), ...command, ...flags], {
    cwd,
    encoding: 'utf8',
    timeout: 90000,
    shell: !cli && process.platform === 'win32',
  })
}

const cwd = await mkdtemp(join(tmpdir(), 'ak-wardrobe-consumer-'))
const write = (file, value) => writeFile(join(cwd, file), value)
const node = (...argv) => execFileSync(process.execPath, argv, { cwd, timeout: 90000, encoding: 'utf8' })
try {
  // A directory override selects the build output, never a different package.
  const expected = new Map()
  for (const name of ['themes', 'react', 'characters', 'wardrobe']) {
    const source = join(root, 'packages', name === 'react' ? 'ui' : name)
    const pkg = await json(join(source, 'package.json'))
    assert.equal(pkg.name, '@loie-ui/' + name)
    const file = 'loie-ui-' + name + '-' + pkg.version + '.tgz'
    const path = join(archives, file)
    const stat = await lstat(path)
    assert.ok(stat.isFile() && stat.size <= 16 * 1024 * 1024, 'Expected a local file: ' + path)
    const bytes = await readFile(path)
    const [packed] = JSON.parse(npm(source, 'pack', '--dry-run', '--json'))
    assert.equal(packed.filename, file)
    assert.equal(
      'sha512-' + createHash('sha512').update(bytes).digest('base64'),
      packed.integrity,
      'Archive does not match this build. Repack ' + pkg.name,
    )
    await write(file, bytes)
    dependencies[pkg.name] = 'file:./' + file
    expected.set(pkg.name, pkg.version)
  }
  await write('package.json', JSON.stringify({ private: true, type: 'module', dependencies }))
  npm(cwd, 'install')
  for (const [name, release] of expected) {
    const pkg = await json(join(cwd, 'node_modules', name, 'package.json'))
    assert.equal(pkg.name, name)
    assert.equal(pkg.version, release)
  }
  console.log('PASS installed four local packages offline with React', dependencies.react)

  await copyFile(join(root, 'tests/wardrobe-consumer/App.tsx'), join(cwd, 'App.tsx'))
  await copyFile(join(root, 'tests/wardrobe-consumer/DirectoryApp.tsx'), join(cwd, 'DirectoryApp.tsx'))
  await copyFile(
    join(cwd, 'node_modules/@loie-ui/react/ai/examples/pack-switcher.tsx'),
    join(cwd, 'pack-switcher.tsx'),
  )
  await write(
    'client.tsx',
    `
    import { hydrateRoot } from 'react-dom/client'
    import '@loie-ui/react/style.css'
    import '@loie-ui/themes/style.css'
    import '@loie-ui/wardrobe/style.css'
    import { App } from './App.js'
    const scope = location.hash === '#second' ? 'second-app' : 'test-app'
    hydrateRoot(document.getElementById('root')!, <App namespace={scope} />, {
      onRecoverableError(error) { throw error }
    })
  `,
  )
  for (const [mode, resolver] of [
    ['NodeNext', 'NodeNext'],
    ['ESNext', 'Bundler'],
  ]) {
    node(
      './node_modules/typescript/bin/tsc',
      '--strict',
      '--noUncheckedSideEffectImports',
      '--jsx',
      'react-jsx',
      '--target',
      'ES2022',
      '--module',
      mode,
      '--moduleResolution',
      resolver,
      ...(resolver === 'Bundler' ? ['--noEmit'] : []),
      'client.tsx',
      'DirectoryApp.tsx',
      'pack-switcher.tsx',
    )
    console.log('PASS TypeScript', resolver)
  }
  // Only the app was transpiled. Node loads each package via its own exports.
  const markup = node(
    '--input-type=module',
    '-e',
    `
    import { createElement } from 'react'
    import { renderToString } from 'react-dom/server'
    import { App } from './App.js'
    process.stdout.write(renderToString(createElement(App)))
  `,
  )
  assert.match(markup, /data-theme="neutral"/)
  assert.match(markup, /id="draft"/)
  assert.ok(markup.includes('换装'))
  const bundle = await build({
    absWorkingDir: cwd,
    entryPoints: ['client.tsx', 'DirectoryApp.tsx'],
    bundle: true,
    jsx: 'automatic',
    outdir: 'public',
    loader: { '.webp': 'file' },
    metafile: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  const styles = bundle.metafile.outputs['public/client.css'].inputs
  for (const name of ['react', 'themes', 'wardrobe'])
    assert.ok(
      Object.entries(styles).some(
        ([path, asset]) =>
          path.startsWith('node_modules/@loie-ui/' + name + '/') && asset.bytesInOutput > 0,
      ),
      'No CSS output for ' + name,
    )
  console.log('PASS SSR and client bundle with all three public stylesheets')
  // Separate entry points keep the existing offline consumer free of catalog code.
  for (const name of ['wardrobe', 'characters']) {
    const entry = 'node_modules/@loie-ui/' + name + '/dist/directory.js'
    assert.ok(!bundle.metafile.outputs['public/client.js'].inputs[entry], 'Unexpected ' + entry)
    assert.ok(
      bundle.metafile.outputs['public/DirectoryApp.js'].inputs[entry]?.bytesInOutput > 0,
      'Missing ' + entry,
    )
  }
  console.log('PASS only the directory consumer includes both directory modules')
  if (args.includes('--browser')) {
    await write(
      'public/index.html',
      `<!doctype html><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <link rel="stylesheet" href="client.css"><div id="root">${markup}</div>
      <script>window.originalDraft=document.getElementById('draft')</script>
      <script src="client.js"></script>`,
    )
    const { checkWardrobe } = await import('../tests/wardrobe-consumer/browser.mjs')
    await checkWardrobe(join(cwd, 'public/index.html'))
    await copyFile(
      join(root, 'tests/wardrobe-consumer/directory-fixture.mjs'),
      join(cwd, 'directory-fixture.mjs'),
    )
    const { checkWardrobeDirectory } = await import('../tests/wardrobe-consumer/directory-browser.mjs')
    await checkWardrobeDirectory(cwd)
  }
} finally {
  await stop()
  await rm(cwd, { recursive: true, force: true })
}
