// Local smoke test with a standalone, offline Playwright browser.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { resolve, basename, join } from 'node:path'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const executablePath = process.env.AU_HEADLESS_SHELL
if (executablePath)
  assert.match(basename(executablePath), /^(chrome-headless-shell|headless_shell)(\.exe)?$/)
const out = resolve('artifacts/workflow')
const js = await build({
  stdin: {
    loader: 'tsx',
    resolveDir: process.cwd(),
    contents: `
 import {createRoot} from 'react-dom/client'
 import {flushSync} from 'react-dom'
 import {ThemeProvider,themeNames} from './packages/ui/src/provider'
 import {ChatTranscript,ToolApproval,RunTimeline,MessageBranches} from './packages/ui/src/workflow'
 import './packages/ui/src/base.css'
 import './packages/ui/src/workflow.css'
 import './packages/themes/src/style.css'
 import './packages/ui/src/motion.css'
 const root=createRoot(document.getElementById('root'))
 let rows=Array.from({length:60},(_,index)=>({id:String(index),children:'Message '+index+' · '+'.'.repeat((index%4)*90)}))
 let props
 window.themes=themeNames
 window.decisions=[]
 window.receipt=null
 window.confirmFromHost=(result)=>{window.receipt=result;window.render(props)}
 function prepend(){
   rows=[...Array.from({length:5},(_,i)=>({id:'extra'+i,children:'Older '+i})),...rows]
   window.render(props)
 }
 window.append=()=>{rows=[...rows,{id:'x'+rows.length,children:'Next entry '+rows.length}];window.render(props)}
 window.render=(settings)=>{
  props=settings
  flushSync(()=>root.render(<ThemeProvider {...props}>
   <main style={{display:'grid',padding:12,gap:8,gridTemplateColumns:'minmax(0,1fr)'}}>
    <ChatTranscript height={180} items={rows} onLoadOlder={prepend}/>
    <ToolApproval id="calendar-732" title="Share calendar" description="Only available times" result={window.receipt} onDecision={decision=>{window.decisions.push(decision)}}/>
    <RunTimeline items={[{id:'a',title:'Compile the report',status:'success'},{id:'b',title:'Schedule release',parallel:'A',status:'running'},{id:'c',title:'Update the archive',parallel:'A',status:'error',description:'The server did not respond.'}]} onRetry={()=>{}} onCancel={()=>{}}/>
    <MessageBranches items={[{id:'x',children:'First draft'},{id:'y',children:'Second draft'}]} onRegenerate={()=>{}}/>
   </main>
  </ThemeProvider>))
 }
 `,
  },
  bundle: true,
  write: false,
  outdir: 'dist',
  jsx: 'automatic',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
})
const profile = await mkdtemp(join(tmpdir(), 'aurelia-flow-'))
let browser
try {
  console.log(new Date().toISOString(), profile, process.pid, 'pipe only')
  browser = await chromium.launchPersistentContext(profile, {
    headless: true,
    offline: true,
    executablePath,
  })
  const page = browser.pages()[0]
  page.setDefaultTimeout(3500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.setContent('<!DOCTYPE html><style>body{margin:0}</style><main id="root"></main>')
  await page.addStyleTag({ content: js.outputFiles.find((f) => f.path.endsWith('.css')).text })
  await page.addScriptTag({ content: js.outputFiles.find((f) => f.path.endsWith('.js')).text })
  await mkdir(out, { recursive: true })
  let count = 0
  for (const width of [320, 900]) {
    await page.setViewportSize({ width, height: 760 })
    const cases = await page.evaluate(() => {
      let ran = 0,
        errors = []
      for (const theme of window.themes)
        for (const size of ['small', 'medium', 'large'])
          for (const mode of ['light', 'dark'])
            for (const locale of ['zh-CN', 'en-US']) {
              window.render({ theme, size, mode, locale })
              const root = document.querySelector('#root > .au-root')
              if (
                root?.dataset.theme !== theme ||
                root.dataset.size !== size ||
                root.dataset.mode !== mode ||
                root.lang !== locale ||
                document.documentElement.scrollWidth > innerWidth ||
                [...document.querySelectorAll('.au-wf,.au-wf-tools,.au-run-copy')].some(
                  (el) => el.clientWidth + 2 < el.scrollWidth,
                )
              )
                errors.push({ theme, size, mode, locale })
              ran++
            }
      return { ran, errors }
    })
    assert.deepEqual(cases.errors, [])
    count += cases.ran
    await page.evaluate(() =>
      window.render({ theme: 'thunder', size: 'medium', locale: 'en-US', mode: 'light' }),
    )
    await page.screenshot({ path: join(out, 'example-' + width + '.png'), fullPage: true })
  }
  const log = page.getByRole('log')
  const gap = () => log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)
  const offset = () =>
    log.evaluate((el) => {
      const top = el.getBoundingClientRect().top
      const r = Array.from(el.querySelectorAll('.au-transcript-row')).find(
        (e) => e.getBoundingClientRect().bottom > top,
      )
      return [r.innerText, r.getBoundingClientRect().top - top]
    })
  assert.ok((await gap()) <= 1)
  await log.evaluate((el) => {
    el.scrollTop = 300
  })
  await page.getByRole('button', { name: 'Jump to latest' }).waitFor()
  const before = await offset()
  await page.evaluate(() => window.append())
  assert.deepEqual(before, await offset())
  await page.getByRole('button', { name: 'Load older messages' }).click()
  await page.getByText('Older 4').waitFor()
  const after = await offset()
  assert.equal(before[0], after[0])
  assert.ok(Math.abs(before[1] - after[1]) <= 1)
  await page.getByRole('button', { name: 'Jump to latest' }).click()
  await page.evaluate(() => window.append())
  await page.waitForFunction(() => {
    const e = document.querySelector('[role=log]')
    return e.scrollHeight - e.clientHeight - e.scrollTop <= 1
  })
  await page.getByRole('button', { name: 'Reject' }).click()
  assert.equal(await page.getByRole('textbox').evaluate((e) => e === document.activeElement), true)
  await page.getByRole('textbox').fill('No consent')
  await page.getByRole('button', { name: 'Reject' }).click()
  await page.getByText(/Waiting for confirmation/).waitFor()
  assert.equal(await page.getByText('Rejected', { exact: true }).count(), 0)
  assert.equal(await page.getByRole('button', { name: 'Approve' }).count(), 0)
  assert.deepEqual(await page.evaluate(() => window.decisions), [
    { id: 'calendar-732', decision: 'rejected', reason: 'No consent' },
  ])
  await page.evaluate(() => window.confirmFromHost({ ...window.decisions[0], id: 'other' }))
  await page.getByRole('alert').waitFor()
  assert.equal(await page.getByText('No consent').count(), 0)
  await page.evaluate(() => window.confirmFromHost(window.decisions[0]))
  await page.getByText('Rejected').waitFor()
  await page.getByText('No consent').waitFor()
  await page.locator('.au-approval-result[data-source=server][data-result=rejected]').waitFor()
  await page.getByRole('button', { name: 'Retry' }).click()
  await page.getByText('Retry requested').waitFor()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByText('Cancellation requested').waitFor()
  await page.getByRole('group', { name: 'Message versions' }).focus()
  await page.keyboard.press('ArrowRight')
  await page.getByText('Second draft').waitFor()
  assert.deepEqual(errors, [])
  console.log(count, 'render checks plus anchor, resume, approval, timeline, versions passed')
} finally {
  await browser?.close()
  if (process.platform !== 'win32')
    for (let i = 0; i < 2; i++) {
      await new Promise((r) => setTimeout(r, 600))
      assert(
        !execFileSync('ps', ['-axo', 'command='], { encoding: 'utf8' }).includes(
          '--user-data-dir=' + profile,
        ),
      )
    }
  await rm(profile, { recursive: true, force: true })
}
