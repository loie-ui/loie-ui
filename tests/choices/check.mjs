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
const out = resolve('artifacts/choices')
const js = await build({
  stdin: {
    loader: 'tsx',
    resolveDir: process.cwd(),
    contents: `
 import {createRoot} from 'react-dom/client'
 import {flushSync} from 'react-dom'
 import {ThemeProvider,themeNames} from './packages/ui/src/provider'
 import {ShowChoices,ChoiceGroup,CheckboxGroup,Radio} from './packages/ui/src/choices'
 import {Icon} from './packages/ui/src/icon'
 import './packages/ui/src/base.css'
 import './packages/ui/src/choices.css'
 import './packages/themes/src/style.css'
 import './packages/ui/src/motion.css'
 const root=createRoot(document.getElementById('root'))
 const opts=[
   {value:'map',label:'Map',icon:<Icon name="map"/>,description:'Explore the coast'},
   {value:'forest',label:'Forest',icon:<Icon name="leaf"/>,description:'Walk the forest trail'},
   {value:'museum',label:'Museum',icon:<Icon name="palette"/>,description:'View the art collection'}
 ]
 window.themes=themeNames
 window.render=({theme,size,locale,mode})=>flushSync(()=>root.render(<ThemeProvider theme={theme} mode={mode} size={size} locale={locale}>
   <form style={{display:'grid',gap:20,padding:18,gridTemplateColumns:'minmax(0,1fr)'}}>
    <ChoiceGroup label="Preview" options={opts} defaultValue={['map']} required/>
    <Radio name="consent" value="yes">Yes</Radio>
    <ChoiceGroup label="Display" name="one" options={opts} defaultValue={['map']}/>
    <CheckboxGroup label="Tags" name="tags" options={opts} defaultValue={['museum']} showSelectAll/>
    <ShowChoices question="What should I include?" multiple max={2} name="choice" options={opts} allowOther/>
    <ShowChoices question="Pick a starting point" options={opts} allowOther/>
   </form>
 </ThemeProvider>))
 `,
  },
  bundle: true,
  write: false,
  outdir: 'dist',
  jsx: 'automatic',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
})
const profile = await mkdtemp(join(tmpdir(), 'aurelia-choice-'))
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
                [...document.querySelectorAll('.au-choices,.au-choice-card')].some(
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
      window.render({ theme: 'verdant', size: 'medium', locale: 'en-US', mode: 'light' }),
    )
    await page.screenshot({ path: join(out, 'example-' + width + '.png'), fullPage: true })
  }
  const previews = page.getByRole('radiogroup', { name: 'Preview' }).getByRole('radio')
  await previews.first().focus()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await previews.last().isChecked(), true)
  assert.deepEqual(await page.locator('form').evaluate((f) => Array.from(new FormData(f).keys())), [
    'one',
    'tags',
  ])
  const one = page.locator('[name="one"]')
  await one.first().focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await one.nth(1).isChecked(), true)
  await page.getByLabel('Select all').click()
  assert.deepEqual(await page.locator('form').evaluate((form) => new FormData(form).getAll('tags')), [
    'map',
    'forest',
    'museum',
  ])
  const question = page.getByRole('group', { name: 'What should I include?' })
  await question.getByRole('checkbox').first().focus()
  await page.keyboard.press('Space')
  const other = question.getByRole('textbox')
  await other.fill('Museum of the sea')
  await page.keyboard.press('Enter')
  assert.equal(
    await question
      .getByRole('status')
      .innerText()
      .then((t) => t.includes('Map, Museum of the sea')),
    true,
  )
  assert.deepEqual(await page.locator('form').evaluate((form) => new FormData(form).getAll('choice')), [
    'map',
    'Museum of the sea',
  ])
  assert.equal(await page.locator('form').evaluate((form) => form.checkValidity()), false)
  await page.getByRole('group', { name: 'Pick a starting point' }).getByRole('button').first().focus()
  await page.keyboard.press('Enter')
  await page.getByRole('group', { name: 'Pick a starting point' }).getByRole('status').waitFor()
  assert.equal(await page.locator('form').evaluate((form) => form.checkValidity()), true)
  await page.locator('form').evaluate((form) => form.reset())
  await other.waitFor()
  assert.equal(await one.first().isChecked(), true)
  assert.equal(await previews.first().isChecked(), true)
  assert.deepEqual(errors, [])
  console.log(count, 'render checks plus keyboard, form submission and native reset passed')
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
