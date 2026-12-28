// Smoke-test the files available from the download bar, outside the monorepo.
// Run with tsx after pack:local. The site does not distribute the package archives.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { copyFile, readFile, mkdir, writeFile, mkdtemp, rm, cp } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { build, stop } from 'esbuild'
import { withOfflineSite } from '../tests/site/offline-browser.mjs'
import { templates, templateIds } from '../site/template-index.ts'

const packages = resolve(process.argv[2] || 'artifacts')
const reportDir = resolve('artifacts/template-checks')
await mkdir(reportDir, { recursive: true })
const report = { started: new Date().toISOString(), packages: {}, templates: [], errors: [] }
const json = async (file) => JSON.parse(await readFile(file, 'utf8'))
const hash = async (file) =>
  createHash('sha256')
    .update(await readFile(file))
    .digest('hex')
const locked = (await json('package-lock.json')).packages
const dependencies = Object.fromEntries(
  ['react', 'react-dom', '@types/react', '@types/react-dom', 'typescript'].map((k) => [
    k,
    locked['node_modules/' + k].version,
  ]),
)
if (process.env.AURELIA_REACT_MAJOR === '18')
  Object.assign(dependencies, {
    react: '18.2.0',
    'react-dom': '18.2.0',
    '@types/react': '18',
    '@types/react-dom': '18',
  })
const cwd = await mkdtemp(join(tmpdir(), 'loie-template-check-'))
const tmp = (...path) => join(cwd, ...path)
const run = (binary, args) => execFileSync(binary, args, { cwd, stdio: 'inherit', timeout: 120000 })
const install = () => {
  const args = [
    'install',
    '--ignore-scripts',
    '--prefer-offline',
    '--no-audit',
    '--no-fund',
    '--fetch-retries=1',
    '--fetch-timeout=16000',
  ]
  if (process.env.npm_execpath) run(process.execPath, [process.env.npm_execpath, ...args])
  else run(process.platform === 'win32' ? 'npm.cmd' : 'npm', args)
}
try {
  console.log(report.started, cwd)
  report.licenseSHA256 = await hash('LICENSE')
  for (const path of ['themes', 'ui', 'markdown', 'characters', 'wardrobe', 'charts']) {
    const pkg = await json('packages/' + path + '/package.json')
    const file = pkg.name.slice(1).replace('/', '-') + '-' + pkg.version + '.tgz'
    await copyFile(join(packages, file), tmp(file))
    dependencies[pkg.name] = 'file:./' + file
    report.packages[pkg.name] = { file, version: pkg.version, sha256: await hash(tmp(file)) }
  }
  await writeFile(
    tmp('package.json'),
    JSON.stringify({ name: 'loie-site-consumer', type: 'module', private: true, dependencies }),
  )
  install()
  for (const name of Object.keys(report.packages)) {
    const entry = tmp('node_modules', name)
    const meta = await json(join(entry, 'package.json'))
    assert.equal(meta.version, report.packages[name].version)
    assert.equal(await hash(join(entry, 'LICENSE')), report.licenseSHA256)
    assert.equal(meta.license, 'MIT')
    assert.ok((await readFile(join(entry, 'NOTICE.md'))).length > 100)
  }
  const manifest = await json(tmp('node_modules/@loie-ui/react/ai/manifest.json'))
  const chartExports = manifest.optionalPackages['@loie-ui/charts']
  report.react = (await json(tmp('node_modules/react/package.json'))).version
  report.engine = (await json(tmp('node_modules/echarts/package.json'))).version
  assert.equal(report.engine, '6.1.0')
  assert.ok(chartExports.includes('AreaChart'))
  const options = {
    absWorkingDir: cwd,
    platform: 'browser',
    bundle: true,
    jsx: 'automatic',
    minify: true,
    metafile: true,
    define: { 'process.env.NODE_ENV': '"production"' },
    target: 'es2022',
  }
  await writeFile(tmp('base.tsx'), "import {Button} from '@loie-ui/react'; console.log(Button)")
  const base = await build({
    ...options,
    entryPoints: ['base.tsx'],
    outfile: tmp('base.js'),
    write: false,
  })
  const hasEngine = (meta) =>
    Object.keys(meta.inputs).some((path) => /node_modules\/(?:echarts|zrender)\//.test(path))
  assert.ok(!hasEngine(base.metafile), 'Base React package imports the optional chart engine')
  report.baseChartRuntime = false
  const sourceDir = resolve('site/public/templates')
  const entries = []
  for (const id of templateIds) {
    const files = templates[id].files
    for (const file of files) {
      const src = join(sourceDir, file)
      const dest = tmp(id, file.split('/').pop())
      await mkdir(tmp(id), { recursive: true })
      await copyFile(src, dest)
      assert.equal(await hash(dest), await hash(src))
    }
    const app = './' + id + '/' + files[0].split('/').pop().slice(0, -4)
    entries.push(
      'import ' + id + " from '" + app + "'\nimport './" + id + '/' + files[1].split('/').pop() + "'",
    )
  }
  // Supply site illustrations as a separate, read-only input. No private packs
  // or maintenance-only resources are needed to render the templates.
  await cp('site/public/art', tmp('art'), { recursive: true })
  const main = [
    "import {createRoot} from 'react-dom/client'",
    "import {ThemeProvider} from '@loie-ui/react'",
    "import '@loie-ui/react/style.css'",
    "import '@loie-ui/themes/style.css'",
    'import {' + chartExports.join(',') + "} from '@loie-ui/charts'",
    "import '@loie-ui/charts/style.css'",
    ...entries,
    'const charts={' + chartExports.join(',') + '}',
    'if (Object.values(charts).some((c)=>!c)) throw Error("Missing runtime export")',
    'const examples={' + templateIds.join(',') + '}',
    'const Template = examples[location.hash.slice(1) as keyof typeof examples]',
    'createRoot(document.getElementById("root")!).render(<ThemeProvider theme="neutral"><Template /></ThemeProvider>)',
  ].join('\n')
  await writeFile(tmp('application.tsx'), main)
  await writeFile(
    tmp('tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        lib: ['DOM', 'DOM.Iterable', 'ES2022'],
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'react-jsx',
        strict: true,
        skipLibCheck: true,
        noEmit: true,
      },
      include: ['application.tsx'],
    }),
  )
  run(process.execPath, [tmp('node_modules/typescript/bin/tsc'), '--noEmit'])
  const bundle = await build({
    ...options,
    entryPoints: ['application.tsx'],
    outfile: tmp('application.js'),
    loader: { '.webp': 'dataurl', '.png': 'dataurl' },
  })
  assert.ok(hasEngine(bundle.metafile))
  await writeFile(
    tmp('index.html'),
    '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><link href="application.css" rel="stylesheet"><body style="margin:0"><div id="root"></div><script src="application.js"></script></body></html>',
  )
  const url = pathToFileURL(tmp('index.html')).href
  await withOfflineSite(async (p) => {
    for (const id of templateIds) {
      // A fresh document per route prevents one template masking a failed mount.
      await p.goto(url + '?demo=' + id + '#' + id)
      await p.locator('#root .au-root').first().waitFor()
      if (id === 'analytics') await p.locator('.lx-an-trend canvas').waitFor()
      const text = await p.locator('#root').innerText()
      assert.ok(text.trim().length > 16, id)
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        id + ' overflow',
      )
      report.templates.push(id)
    }
  }, report)
  report.status = 'pass'
  console.log(
    'PASS packed React',
    report.react,
    'ECharts',
    report.engine,
    'standalone downloads',
    report.templates.length,
  )
} catch (e) {
  report.status = 'fail'
  report.failure = String(e).slice(0, 700)
  throw e
} finally {
  stop()
  await rm(cwd, { recursive: true, force: true })
  report.finished = new Date().toISOString()
  await writeFile(
    join(reportDir, 'consumer-' + Date.now() + '.json'),
    JSON.stringify(report, null, 2) + '\n',
  )
}
