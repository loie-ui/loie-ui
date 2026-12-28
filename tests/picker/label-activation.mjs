// Run with node tests/picker/label-activation.mjs. Native label activation needs a real browser.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { build, stop } from 'esbuild'
import { chromium } from 'playwright'

const root = fileURLToPath(new URL('../../', import.meta.url))
const executablePath = process.env.AU_HEADLESS_SHELL
if (executablePath)
  assert.match(basename(executablePath), /^(?:chrome-headless-shell|headless_shell)(?:\.exe)?$/)
const source = `
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { Select, MultiSelect, TreeSelect, Cascader, ThemeProvider } from '@loie-ui/react'
import './packages/themes/src/style.css'
import './packages/ui/src/base.css'
import './packages/ui/src/controls.css'
import './packages/ui/src/picker.css'
const root = createRoot(document.querySelector('main'))
const flat = [
  {value: 'a', label: 'Alpha', group: 'Letters'},
  {value: 'b', label: 'Beta'},
  {value: 'c', label: 'Closed', disabled: true},
]
const tree = [{value: 'parent', label:'Parent', children: flat}]
window.mount = (kind) => {
  flushSync(() => root.render(null))
  window.log = {events: [], changes: [], clicks: 0, submissions: []}
  const props = {
    id: 'pick', name: 'letter', placeholder: 'Choose', allowClear: true,
    onOpenChange: state => window.log.events.push(state),
    onChange: value => window.log.changes.push(value),
    onClick: () => window.log.clicks++,
  }
  const control = kind === 'multi' ? <MultiSelect {...props} options={flat} showSearch maxCount={1}/>
    : kind === 'cascade' ? <Cascader {...props} options={tree}/>
    : kind === 'tree' ? <TreeSelect {...props} options={tree}/>
    : <Select {...props} options={flat} showSearch required disabled={kind === 'disabled'}/>
  function save(event) {
    event.preventDefault()
    window.log.submissions.push(new FormData(event.currentTarget).getAll('letter'))
  }
  flushSync(() => root.render(
    <ThemeProvider key={kind} locale="en-US">
      <form onSubmit={save}>
        <label htmlFor="pick" style={{ display:'grid', width:284 }}>
          <span>Letter</span>
          {control}
        </label>
        <button type="submit" style={{ marginTop:10, width:200, height:36 }}>Submit</button>
        <button type="reset">Reset</button>
      </form>
    </ThemeProvider>
  ))
}
`
const profile = await mkdtemp(join(tmpdir(), 'loie-picker-label-'))
function owned() {
  if (process.platform === 'win32') return []
  return execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
    .split('\n')
    .filter((line) => line.includes('--user-data-dir=' + profile))
    .map((line) => parseInt(line.trim()))
}
const report = {
  started: new Date().toISOString(),
  profile: basename(profile),
  tests: [],
  errors: [],
  cleanup: [],
}
let context
try {
  const { outputFiles } = await build({
    absWorkingDir: root,
    tsconfig: 'tsconfig.json',
    stdin: { contents: source, loader: 'tsx', resolveDir: root },
    bundle: true,
    write: false,
    outdir: 'out',
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  context = await chromium.launchPersistentContext(profile, {
    executablePath,
    headless: true,
    hasTouch: true,
    offline: true,
    serviceWorkers: 'block',
    viewport: { width: 375, height: 812 },
    reducedMotion: 'reduce',
  })
  report.browser = context.browser().version()
  report.pids = owned()
  const page = context.pages()[0]
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.setDefaultTimeout(2000)
  await page.setContent('<!doctype html><meta charset="utf-8"><main></main>')
  await page.addStyleTag({ content: outputFiles.find((file) => file.path.endsWith('.css')).text })
  await page.addScriptTag({ content: outputFiles.find((file) => file.path.endsWith('.js')).text })
  const field = page.locator('#pick')
  const popup = page.locator('.au-pick-popup')
  const search = popup.locator('input')
  const option = (name) => popup.getByRole('option', { name, exact: true })
  const submit = page.getByRole('button', { name: 'Submit' })
  const read = () => page.evaluate(() => window.log)
  async function test(input, kind, check) {
    const result = { input, kind }
    try {
      await page.evaluate((name) => window.mount(name), kind)
      await check()
      result.pass = true
    } catch (error) {
      result.pass = false
      result.error = error.message.slice(0, 340)
    }
    result.observed = await read()
    report.tests.push(result)
  }
  for (const input of ['click', 'tap']) {
    const activate = (target) => target[input]()
    // Locator actions reject disabled controls before sending input. Verify the
    // hit target and attempt an ordinary pointer gesture at that exact point.
    async function attemptDisabled(target) {
      await target.waitFor()
      const { x, y, hit } = await target.evaluate((el) => {
        const r = el.getBoundingClientRect()
        const x = r.left + r.width / 2,
          y = r.top + r.height / 2
        return { x, y, hit: el.contains(document.elementFromPoint(x, y)) }
      })
      assert.ok(hit)
      if (input === 'tap') await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
    }
    await test(input, 'single', async () => {
      await activate(page.getByText('Letter', { exact: true }))
      await search.fill('Bet')
      await activate(option('Beta'))
      assert.deepEqual((await read()).events, [true, false])
      assert.equal(await field.inputValue(), 'b')
      await activate(submit)
      await activate(page.getByRole('button', { name: 'Clear selection' }))
      assert.equal(await field.inputValue(), '')
      assert.equal(await field.evaluate((el) => el.validity.valueMissing), true)
      await activate(submit)
      assert.deepEqual(await read(), {
        clicks: 1,
        events: [true, false],
        changes: ['b', ''],
        submissions: [['b']],
      })
    })
    await test(input, 'multi', async () => {
      await activate(field)
      assert.deepEqual(await read(), { clicks: 1, events: [true], changes: [], submissions: [] })
      await activate(popup.getByText('Letters'))
      assert.deepEqual((await read()).events, [true])
      await attemptDisabled(option('Closed'))
      await activate(option('Alpha'))
      await attemptDisabled(option('Beta'))
      assert.deepEqual((await read()).changes, [['a']])
      assert.equal(await search.evaluate((el) => el === document.activeElement), true)
      await activate(popup.getByRole('button', { name: 'Done' }))
      await activate(submit)
      assert.deepEqual(await read(), {
        clicks: 1,
        events: [true, false],
        changes: [['a']],
        submissions: [['a']],
      })
    })
    for (const kind of ['tree', 'cascade']) {
      await test(input, kind, async () => {
        await activate(field)
        await activate(popup.locator('.au-pick-expander').first())
        assert.deepEqual((await read()).events, [true])
        await activate(option('Beta'))
        await activate(submit)
        const value = kind === 'tree' ? 'b' : ['parent', 'b']
        const encoded = kind === 'tree' ? 'b' : JSON.stringify(value)
        assert.deepEqual(await read(), {
          clicks: 1,
          events: [true, false],
          changes: [value],
          submissions: [[encoded]],
        })
      })
    }
    await test(input, 'disabled', async () => {
      await attemptDisabled(page.getByText('Letter', { exact: true }))
      assert.equal(await field.isDisabled(), true)
      await activate(submit)
      assert.deepEqual(await read(), { clicks: 0, events: [], changes: [], submissions: [[]] })
    })
  }
  await test('keyboard', 'search', async () => {
    await field.focus()
    await page.keyboard.press('Enter')
    await search.fill('Alph')
    await search.click({ position: { x: 1, y: 8 } })
    assert.equal(await search.evaluate((el) => el.selectionStart), 0)
    await page.keyboard.press('ArrowRight')
    assert.equal(await search.evaluate((el) => el.selectionStart), 1)
    await page.keyboard.press('Enter')
    assert.equal(await field.evaluate((el) => el === document.activeElement), true)
    await page.keyboard.press('Space')
    await search.press('Escape')
    await submit.click()
    await page.getByRole('button', { name: 'Reset' }).click()
    await page.waitForFunction(() => document.querySelector('#pick').value === '')
    assert.equal(await field.inputValue(), '')
    assert.deepEqual(await read(), {
      clicks: 0,
      events: [true, false, true, false],
      changes: ['a'],
      submissions: [['a']],
    })
  })
} finally {
  await stop()
  await context?.close()
  for (const ms of [150, 550]) {
    await wait(ms)
    report.cleanup.push(owned())
  }
  if (!report.cleanup.at(-1).length) await rm(profile, { recursive: true, force: true })
  console.log(JSON.stringify(report))
}
assert.deepEqual(report.errors, [])
assert.deepEqual(report.cleanup, [[], []])
assert.ok(
  report.tests.every((test) => test.pass),
  'Picker label regression. See the individual results above.',
)
