/**
 * Validate the three local tarballs in a project without workspace aliases.
 * Pass --browser for the full run with Playwright's isolated Chromium.
 * AU_HEADLESS_SHELL may pin an existing dedicated test binary.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as pause } from 'node:timers/promises'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { verifyStreamExample } from './stream-example-browser.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = (path) => readFile(path, 'utf8')
const json = async (path) => JSON.parse(await read(path))
const lock = (await json(join(root, 'package-lock.json'))).packages
const v = (name) => lock['node_modules/' + name].version
const react18 = process.env.AURELIA_REACT_MAJOR === '18'
const args = process.argv.slice(2)
assert.ok(!args.length || (args.length === 1 && args[0] === '--browser'), 'Expected [--browser]')
const shell = process.env.AU_HEADLESS_SHELL || undefined
if (shell)
  assert.match(
    basename(shell),
    /^(chrome-headless-shell|headless_shell)(\.exe)?$/,
    'Use a dedicated test browser',
  )
const version = lock['packages/markdown'].version
const dependencies = {
  react: react18 ? '18.2.0' : v('react'),
  'react-dom': react18 ? '18.2.0' : v('react-dom'),
  '@types/react': react18 ? '18' : v('@types/react'),
  '@types/react-dom': react18 ? '18' : v('@types/react-dom'),
  typescript: v('typescript'),
}
const cwd = await mkdtemp(join(tmpdir(), 'aurelia-markdown-'))
const path = (...pieces) => join(cwd, ...pieces)
const write = (file, content) => writeFile(path(file), content)
const run = (file, args) =>
  execFileSync(file, args, {
    cwd,
    stdio: 'inherit',
    timeout: 120000,
    shell: process.platform === 'win32' && file === 'npm.cmd',
  })
const sample = [
  '# Dispatch',
  '',
  '**Ready** 👩‍💻',
  '',
  '| Name | Qty |',
  '| --- | ---: |',
  '| Map | 2 |',
  '',
  '~~~ts',
  'const n = 2',
  '~~~',
  '',
  '![No request](https://example.invalid/image.png)',
].join('\n')
const app = `
import {ThemeProvider} from '@loie-ui/react'
import {type ThemeName} from '@loie-ui/themes'
import {AIMessage, Markdown, StreamingMarkdown, useTypewriter, type AIMessageProps} from '@loie-ui/markdown'
const theme:ThemeName='tide'
// @ts-expect-error the public type for content must stay a string
const invalid:AIMessageProps={content:42}
export function Controls(){
 const {text,isTyping}=useTypewriter('done')
 return <output aria-busy={isTyping}>{text}</output>
}
export function App({content, ...playback}:AIMessageProps) {
 return <ThemeProvider theme={theme} locale="en-US" mode="dark">
  <AIMessage content={content} {...playback}/>
  <Markdown content="*fixed*" />
  <StreamingMarkdown content="**draft " instant streaming />
  <Controls />
 </ThemeProvider>
}
`
try {
  for (const name of ['themes', 'react', 'markdown']) {
    const tgz = 'loie-ui-' + name + '-' + version + '.tgz'
    await copyFile(join(root, 'artifacts', tgz), path(tgz))
    dependencies['@loie-ui/' + name] = 'file:./' + tgz
  }
  await write(
    'package.json',
    JSON.stringify({ name: 'au-md-consumer', private: true, type: 'module', dependencies }),
  )
  const install = [
    'install',
    '--no-fund',
    '--no-audit',
    '--ignore-scripts',
    '--prefer-offline',
    '--fetch-retries=1',
    '--fetch-timeout=20000',
    '--fetch-retry-mintimeout=1000',
  ]
  if (process.env.npm_execpath) run(process.execPath, [process.env.npm_execpath, ...install])
  else run(process.platform === 'win32' ? 'npm.cmd' : 'npm', install)
  const mdDir = path('node_modules/@loie-ui/markdown')
  for (const name of ['themes', 'react', 'markdown']) {
    const pkg = await json(path('node_modules/@loie-ui', name, 'package.json'))
    assert.equal(pkg.version, version)
    assert.equal(pkg.name, '@loie-ui/' + name)
  }
  const readme = await read(join(mdDir, 'README.md'))
  const snippet = readme.match(/```tsx\n([\s\S]+?)\n```/)
  assert(snippet, 'Packaged usage snippet missing')
  await write('example.tsx', snippet[1])
  // A recipe must compile when copied from the installed archive. The public
  // example cannot rely on a sibling workspace, a Vite alias or an extra UI kit.
  const references = path('node_modules/@loie-ui/react/ai')
  const { recipes } = await json(join(references, 'recipes.json'))
  const selected = recipes.filter(({ id }) =>
    ['ticket-copilot', 'stream-transport', 'stream-and-choose'].includes(id),
  )
  assert.equal(selected.length, 3)
  const files = selected.flatMap((recipe) => recipe.files)
  for (const file of files) {
    assert.match(file, /^[a-z-]+\.(tsx?|css)$/)
    await copyFile(join(references, 'examples', file), path(file))
  }
  await write('copilot.d.css.ts', 'export {}')
  for (const locale of ['zh-CN', 'en-US']) {
    const guide = await read(join(references, locale, 'useChatStream.md'))
    const code = guide.match(/```tsx\n([\s\S]+?)\n```/)
    assert(code)
    await write(locale + '.tsx', code[1])
  }
  await write('app.tsx', app)
  await write(
    'client.tsx',
    `
 import '@loie-ui/react/style.css'
 import '@loie-ui/themes/style.css'
 import '@loie-ui/markdown/style.css'
 import { createRoot } from 'react-dom/client'
 import { App } from './app.js'
 import type { AIMessageProps } from '@loie-ui/markdown'
 const root=createRoot(document.getElementById('root')!)
 Object.assign(window,{
  play:(props:AIMessageProps)=>root.render(<App {...props} onComplete={()=>document.body.dataset.done='yes'}/>),
  unmount:()=>root.unmount(),
 })
 `,
  )
  for (const [mod, resolution] of [
    ['ESNext', 'Bundler'],
    ['NodeNext', 'NodeNext'],
  ]) {
    run(process.execPath, [
      './node_modules/typescript/bin/tsc',
      '--strict',
      '--noEmit',
      '--noUncheckedSideEffectImports',
      '--jsx',
      'react-jsx',
      '--target',
      'es2022',
      '--module',
      mod,
      '--moduleResolution',
      resolution,
      'example.tsx',
      'client.tsx',
      '--allowArbitraryExtensions',
      'zh-CN.tsx',
      'en-US.tsx',
      'copilot.tsx',
      'stream-and-choose.tsx',
      'read-chat-stream.ts',
    ])
    console.log(
      'Packed declarations + README + ticket copilot + stream reader + bilingual guides ·',
      resolution,
      'passed',
    )
  }
  const common = {
    absWorkingDir: cwd,
    bundle: true,
    jsx: 'automatic',
    target: 'es2022',
    loader: { '.webp': 'file' },
  }
  await build({
    ...common,
    entryPoints: ['copilot.tsx'],
    format: 'esm',
    platform: 'browser',
    outfile: 'ticket.js',
  })
  assert((await read(path('ticket.css'))).includes('.cp-workspace'))
  await build({
    ...common,
    entryPoints: ['app.tsx'],
    format: 'esm',
    platform: 'node',
    packages: 'external',
    outfile: 'server-app.mjs',
  })
  await write(
    'server.mjs',
    `
 import { PassThrough } from 'node:stream'
 import { createElement,version } from 'react'
 import { renderToString,renderToPipeableStream } from 'react-dom/server'
 import assert from 'node:assert/strict'
 import { App } from './server-app.mjs'
 const app=createElement(App,{content:${JSON.stringify(sample)}})
 const html=renderToString(app)
 for(const expected of ['data-theme="tide"', 'data-mode="dark"','<strong>Ready</strong>','👩‍💻','<table>','const n = 2','<em>fixed</em>','<strong>draft</strong>']) assert(html.includes(expected),expected)
 assert(!html.includes('<img'))
 const sink = new PassThrough()
 const chunks=[]
 await new Promise((resolve,reject)=>{
   sink.on('data',part=>chunks.push(part)).on('end',resolve).on('error',reject)
   const output=renderToPipeableStream(app,{onAllReady:()=>output.pipe(sink),onError:reject})
 })
 const result=Buffer.concat(chunks).toString()
 assert(result.includes('<strong>Ready</strong>'))
 assert(result.includes('<strong>draft</strong>'))
 console.log('SSR + pipeable stream · Node',process.version,'React',version,'passed')
 `,
  )
  run(process.execPath, ['server.mjs'])
  const packed = await build({
    ...common,
    entryPoints: ['client.tsx'],
    platform: 'browser',
    format: 'iife',
    write: false,
    minify: true,
    metafile: true,
    define: { 'process.env.NODE_ENV': '"production"' },
    outdir: 'output',
  })
  const css = packed.outputFiles.find((f) => f.path.endsWith('.css'))?.text
  const js = packed.outputFiles.find((f) => f.path.endsWith('.js'))?.text
  assert(js && css)
  assert(
    css.includes('.au-button') &&
      css.includes('tide') &&
      css.includes('.au-md-code') &&
      css.includes('.au-md-scroll'),
  )
  const inputs = Object.keys(packed.metafile.inputs)
  for (const name of ['markdown-it', 'remend', '@loie-ui/markdown', '@loie-ui/react', '@loie-ui/themes'])
    assert(
      inputs.some((f) => f.includes('node_modules/' + name + '/')),
      name,
    )
  console.log('3 tarballs ·', version, 'browser bundle + three CSS entrypoints passed')
  if (shell || args.includes('--browser')) {
    const profile = path('user')
    console.log(new Date().toISOString(), profile, 'browser via pipe, no server')
    const browser = await chromium.launchPersistentContext(profile, {
      executablePath: shell,
      headless: true,
      serviceWorkers: 'block',
      offline: true,
      viewport: { width: 360, height: 720 },
      reducedMotion: 'no-preference',
    })
    try {
      const page = browser.pages()[0]
      page.setDefaultTimeout(4500)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('request', (r) => errors.push(r.url()))
      await page.setContent('<div id="root"></div>')
      await page.addStyleTag({ content: css })
      await page.addScriptTag({ content: js })
      const play = (props) => page.evaluate((p) => window.play(p), props)
      const msg = page.locator('.au-md-message .au-md')
      await play({ content: '**Read', streaming: true, speed: 30, messageId: 'one' })
      await page.waitForFunction(
        () => document.querySelector('.au-md-message strong')?.textContent === 'Rea',
      )
      await play({ content: '**Ready** 👩‍💻', streaming: true, paused: true, messageId: 'one' })
      await page.waitForTimeout(140)
      assert.equal(await msg.textContent(), 'Rea')
      await play({ content: sample, streaming: true, instant: true, messageId: 'one' })
      await msg.locator('table').waitFor()
      await play({ content: sample, instant: true, messageId: 'one' })
      await page.waitForFunction(() => document.body.dataset.done === 'yes')
      assert.equal(await msg.locator('strong').innerText(), 'Ready')
      assert((await msg.innerText()).includes('👩‍💻'))
      assert.equal(await msg.locator('img').count(), 0)
      assert.equal(await msg.locator('pre').innerText(), 'const n = 2\n')
      const dimensions = await msg.evaluate((el) => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        space: getComputedStyle(el).whiteSpace,
        table: getComputedStyle(el.querySelector('.au-md-scroll')).overflow,
        code: getComputedStyle(el.querySelector('.au-md-code figcaption')).display,
      }))
      assert.deepEqual(dimensions, { overflow: 0, space: 'normal', table: 'auto', code: 'flex' })
      await page.evaluate(() => window.unmount())
      assert.equal(await msg.count(), 0)
      assert.deepEqual(errors, [])
      await verifyStreamExample(browser.browser(), common)
      console.log(
        'Browser · 360px incremental typing, pause, flush, CSS, network isolation, unmount passed',
      )
    } finally {
      await browser.close()
      if (process.platform !== 'win32')
        for (let i = 0; i < 2; i++) {
          await pause(520)
          const processes = execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
            .split('\n')
            .filter((line) => line.includes('--user-data-dir=' + profile))
          console.log('Residual browser processes', processes.length)
          assert.equal(processes.length, 0)
        }
    }
  } else
    console.log(
      'Static checks only. Run node scripts/markdown-consumer.mjs --browser for playback and interaction.',
    )
} finally {
  await rm(cwd, { recursive: true, force: true })
}
