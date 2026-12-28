import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir, arch, platform, cpus } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const require = createRequire(import.meta.url)
const root = fileURLToPath(new URL('../../', import.meta.url))
const out = join(root, 'artifacts/stress')
// Use the project's matching headless shell unless a dedicated binary is pinned.
const executablePath = process.env.AU_HEADLESS_SHELL || undefined
if (executablePath && !/^(chrome-headless-shell|headless_shell)(\.exe)?$/.test(basename(executablePath)))
  throw Error('Standalone chrome-headless-shell required')
// Run at the workspace root with node tests/stress/picker.mjs.
// Isolated macOS/Linux headless shell only. No server, live user tabs or remote requests.
const fixture = String.raw`
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import {
  ThemeProvider,
  Select,
  MultiSelect,
  TreeSelect,
  Cascader,
  AttributeSelect,
} from '@loie-ui/react'
import './packages/themes/src/style.css'
import './packages/ui/src/base.css'
import './packages/ui/src/controls.css'
import './packages/ui/src/picker.css'

const host = document.querySelector('main')
host.style.cssText = 'width:720px;padding:36px'
const root = createRoot(host)
const refs = []
const changes = [],
  queries = []
const large = Array.from({ length: 10000 }, (_, i) => ({ value: 'k' + i, label: 'Entry ' + i }))
const disabledBand = large.map((n, i) => (i >= 80 && i < 130 ? { ...n, disabled: true } : n))
const searchData = [
  { value: 'sf', label: '上海' },
  { value: 'bj', label: '北京' },
]
const branch = {
  value: 'branch',
  label: 'Branch',
  children: [
    { value: 'branch', label: 'Duplicate parent' },
    { value: 'leaf', label: 'Leaf' },
  ],
}
const tree = [branch, { value: 'leaf', label: 'Duplicate leaf' }]
const cycle = { value: 'cycle', label: 'Cycle' }
cycle.children = [cycle]
const paths = ['east', 'west'].map((value) => ({
  value,
  label: value,
  children: [
    { value: 'town', label: 'Town' },
    { value: 'town', label: 'Duplicate' },
  ],
}))
const fields = [
  { value: 'region', label: 'Region', options: searchData },
  {
    value: 'stage',
    label: 'Stage',
    options: [
      { value: 'prod', label: 'Production' },
      { value: 'test', label: 'Testing' },
    ],
  },
]
const initial = { field: 'region', operator: 'is', values: ['bj', 'sf'] }
const reset = () => {
  flushSync(() => root.render(null))
  changes.length = queries.length = 0
}
function render(kind, config = {}) {
  const { loading = false, band = false, prune = 0, open } = config
  const shared = {
    name: 'test',
    'aria-label': 'Picker',
    onChange: (v) => changes.push(v),
    onSearch: (s) => queries.push(s),
    placeholder: 'Choose',
    open,
  }
  if (config.track) refs.push(new WeakRef(shared.onChange))
  const options = band ? disabledBand : large
  const node =
    kind === 'select' ? (
      <Select {...shared} options={options} />
    ) : kind === 'multi' ? (
      <MultiSelect {...shared} maxCount={2} options={options} />
    ) : kind === 'tree' ? (
      <TreeSelect {...shared} options={tree} />
    ) : kind === 'cascade' ? (
      <Cascader {...shared} options={paths} />
    ) : kind === 'cycle' ? (
      <Cascader {...shared} options={[cycle, ...paths]} />
    ) : kind === 'search' ? (
      <Select {...shared} showSearch loading={loading} options={searchData} />
    ) : (
      <AttributeSelect
        name="test"
        onChange={shared.onChange}
        defaultValue={initial}
        fields={
          prune === 2
            ? [fields[1]]
            : prune === 1
              ? [{ ...fields[0], options: [searchData[0]] }, fields[1]]
              : fields
        }
      />
    )
  flushSync(() =>
    root.render(
      <ThemeProvider locale="en-US">
        <form>{node}</form>
      </ThemeProvider>,
    ),
  )
}
function read() {
  const owner = document.querySelector('[aria-activedescendant]')
  const active = owner && document.getElementById(owner.getAttribute('aria-activedescendant'))
  const viewport = document.querySelector('.au-pick-column')
  const box = viewport?.getBoundingClientRect()
  const r = active?.getBoundingClientRect()
  const form = document.querySelector('form')
  const rows = [...host.querySelectorAll('[role=option]')]
  return {
    rows: rows.length,
    native: host.querySelectorAll('option').length,
    scrollTop: viewport?.scrollTop,
    scrollHeight: viewport?.scrollHeight,
    active: active?.textContent ?? null,
    pos: Number(active?.getAttribute('aria-posinset') ?? 0),
    setSize: Number(active?.getAttribute('aria-setsize') ?? 0),
    activeVisible: !!(r && r.top >= box.top - 1 && r.bottom <= box.bottom + 1),
    fullyVisibleEnabled: rows.filter((o) => {
      const b = o.getBoundingClientRect()
      return (
        b.top >= box?.top - 1 &&
        b.bottom <= box?.bottom + 1 &&
        o.getAttribute('aria-disabled') === 'false'
      )
    }).length,
    status: host.querySelector('[role=status]')?.textContent,
    open: !!host.querySelector('.au-pick-popup:popover-open'),
    submitted: form ? new FormData(form).getAll('test') : [],
    changes,
    queries,
  }
}
async function cycles(count) {
  refs.length = 0
  for (let i = 0; i < count; i++) {
    for (const kind of ['select', 'multi', 'tree', 'cascade']) {
      render(kind, { open: true, track: true })
      if (!host.querySelector('.au-pick-popup:popover-open')) throw Error('Missing popup ' + kind)
      if (i % 2 === 0) render(kind, { open: false })
      reset()
    }
    render('attribute')
    flushSync(() => host.querySelector('select').click())
    if (!host.querySelector('.au-pick-popup:popover-open')) throw Error('Missing attribute popup')
    reset()
    if (i % 5 === 4) await new Promise(requestAnimationFrame)
  }
  flushSync(() => root.render(<span />))
  reset()
}
window.picker = { render, reset, read, cycles, retained: () => refs.filter((r) => r.deref()).length }
`
const { outputFiles } = await build({
  absWorkingDir: root,
  tsconfig: 'tsconfig.json',
  stdin: { contents: fixture, loader: 'tsx', resolveDir: root },
  bundle: true,
  write: false,
  outdir: 'artifacts/stress',
  minify: true,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
})
const viewport = { width: 1280, height: 800 }
const report = {
  environment: {
    platform: platform(),
    arch: arch(),
    processor: cpus()[0].model,
    react: require('react/package.json').version,
    reactDom: require('react-dom/package.json').version,
    playwright: require('playwright/package.json').version,
    esbuild: require('esbuild/package.json').version,
    viewport,
    offline: true,
    pipeOnly: true,
    executablePath,
    bundleSHA256: createHash('sha256')
      .update(outputFiles.map((f) => f.text).join(''))
      .digest('hex'),
  },
  parameters: {
    wheelPixels: 4600,
    virtualRows: 10000,
    warmup: 5,
    batches: 4,
    cyclesPerBatch: 25,
    componentsPerCycle: 5,
    memory:
      'Two forced GCs per unloaded sample. Heap delta is informational. Callback probes cover Select, MultiSelect, TreeSelect and Cascader.',
    ime: 'CDP composition and text commit, synthetic composing keydown and keyCode 229, then Playwright Enter. Not a system IME.',
  },
  tests: {},
  memory: [],
  errors: [],
  requests: [],
  cleanup: [],
}
await mkdir(out, { recursive: true })
const profile = await mkdtemp(join(tmpdir(), 'au-picker-'))
function processes() {
  return execFileSync('ps', ['-ax', '-o', 'pid=,command='], { encoding: 'utf8' })
    .split('\n')
    .filter((line) => line.includes(profile) && /chrome-headless-shell|headless_shell/.test(line))
    .map((line) => Number(line.trim().split(/\s+/)[0]))
}
function listeners() {
  const ids = [process.pid, ...(report.environment.processes?.ids ?? [])]
  const check = spawnSync('lsof', ['-nP', '-a', '-p', ids.join(','), '-iTCP', '-sTCP:LISTEN', '-Fpn'], {
    encoding: 'utf8',
  })
  if (check.error || ![0, 1].includes(check.status)) throw Error('Cannot inspect task ports')
  return check.stdout.trim().split('\n').filter(Boolean)
}
let context
const start = new Date().toISOString()
console.log({ start, profile, node: process.pid, transport: 'pipe only' })
try {
  context = await chromium.launchPersistentContext(profile, {
    executablePath,
    viewport,
    headless: true,
    offline: true,
    acceptDownloads: false,
    reducedMotion: 'no-preference',
    serviceWorkers: 'block',
    colorScheme: 'light',
  })
  const ids = processes()
  console.log({ ids })
  report.environment.processes = { start, profile, node: process.pid, ids }
  const page = context.pages()[0]
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push(m.text())
  })
  await context.route('**/*', (route) => {
    report.requests.push(route.request().resourceType())
    return route.abort()
  })
  const cdp = await context.newCDPSession(page)
  report.environment.browser = (await cdp.send('Browser.getVersion')).product
  await page.setContent(
    '<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0}</style><button id="before">Start</button><main></main>',
  )
  await page.addStyleTag({ content: outputFiles.find((f) => f.path.endsWith('.css')).text })
  await page.addScriptTag({ content: outputFiles.find((f) => f.path.endsWith('.js')).text })
  page.setDefaultTimeout(1800)
  const read = () => page.evaluate(() => window.picker.read())
  const render = (kind, options = {}) =>
    page.evaluate(([kind, options]) => window.picker.render(kind, options), [kind, options])
  const press = (key) => page.keyboard.press(key)
  async function open(index = 0) {
    await page.locator('select').nth(index).click()
    await page.locator('.au-pick-popup:popover-open').waitFor()
  }
  async function settle() {
    await page.evaluate(async () => {
      for (let n = 0; n < 4; n++) await new Promise(requestAnimationFrame)
    })
  }
  async function test(name, run) {
    try {
      report.tests[name] = await run()
    } catch (e) {
      report.errors.push(name + ' ' + e.message)
    } finally {
      await page.evaluate(() => window.picker.reset())
    }
    console.log(name, report.tests[name] ?? report.errors.at(-1))
  }
  async function wheel() {
    const list = page.locator('.au-pick-column')
    await list.hover()
    await page.mouse.wheel(0, report.parameters.wheelPixels)
    await settle()
    return read()
  }
  for (const kind of ['select', 'multi']) {
    await test(kind + '10000', async () => {
      await render(kind)
      await open()
      const start = await read()
      assert.equal(start.setSize, 10000)
      assert.ok(start.native < 3 && start.rows <= 18 && start.rows > 0, JSON.stringify(start))
      const scrolled = await wheel()
      assert.ok(
        scrolled.scrollTop > 3000 && scrolled.pos > 80 && scrolled.activeVisible && scrolled.rows <= 18,
        JSON.stringify(scrolled),
      )
      await press('Enter')
      const selected = await read()
      const key = 'k' + (scrolled.pos - 1)
      assert.deepEqual(selected.submitted, [key])
      if (kind === 'select') await open()
      await press('End')
      await settle()
      const end = await read()
      assert.ok(end.pos === 10000 && end.activeVisible && end.rows <= 18, JSON.stringify(end))
      await press('Enter')
      const final = await read()
      assert.deepEqual(final.submitted, kind === 'select' ? ['k9999'] : [key, 'k9999'])
      return {
        rows: [start.rows, scrolled.rows, end.rows],
        count: start.setSize,
        scrollTop: scrolled.scrollTop,
        afterWheel: key,
        last: end.active,
        submitted: final.submitted,
      }
    })
  }
  await test('allVisibleDisabled', async () => {
    await render('select', { band: true })
    await open()
    const after = await wheel()
    assert.ok(after.scrollTop > 3000 && after.fullyVisibleEnabled === 0, JSON.stringify(after))
    await press('Enter')
    const result = await read()
    assert.ok(!result.changes.length && result.open, JSON.stringify(result))
    await press('End')
    await settle()
    const end = await read()
    assert.ok(end.pos === 10000 && end.activeVisible, JSON.stringify(end))
    return { scrollTop: after.scrollTop, commits: result.changes.length, end: end.active }
  })
  await test('multiAtLimit', async () => {
    await render('multi')
    await open()
    await press('Enter')
    await press('ArrowDown')
    await press('Enter')
    assert.deepEqual((await read()).submitted, ['k0', 'k1'])
    const disabled = await wheel()
    assert.ok(disabled.scrollTop > 3000 && disabled.fullyVisibleEnabled === 0, JSON.stringify(disabled))
    await press('Enter')
    const after = await read()
    assert.deepEqual(after.submitted, ['k0', 'k1'])
    assert.equal(after.changes.length, 2)
    await press('Home')
    await settle()
    const home = await read()
    assert.ok(home.pos === 1 && home.activeVisible, JSON.stringify(home))
    return { scrollTop: disabled.scrollTop, submitted: after.submitted, home: home.active }
  })
  await test('duplicateTreeKeys', async () => {
    const response = await cdp.send('Runtime.evaluate', {
      expression: 'window.picker.render("tree",{open:true})',
      timeout: 1200,
    })
    assert.ok(!response.exceptionDetails, response.exceptionDetails?.text)
    await page.locator('select').focus()
    await press('ArrowRight')
    await press('ArrowDown')
    await press('Enter')
    const result = await read()
    assert.deepEqual(result.submitted, ['leaf'])
    return { value: result.submitted[0] }
  })
  await test('cyclicCascader', async () => {
    const response = await cdp.send('Runtime.evaluate', {
      expression: 'window.picker.render("cycle",{open:true})',
      timeout: 1200,
    })
    assert.ok(!response.exceptionDetails, response.exceptionDetails?.text)
    const data = await read()
    assert.equal(data.rows, 3)
    return { roots: data.rows }
  })
  await test('scopedCascadeKeys', async () => {
    await render('cascade')
    await open()
    await press('End')
    await press('Enter')
    const branch = await read()
    assert.equal(branch.rows, 3)
    await press('Enter')
    const data = await read()
    assert.deepEqual(data.changes, [['west', 'town']])
    assert.deepEqual(data.submitted, ['["west","town"]'])
    return { path: data.changes[0], submitted: data.submitted }
  })
  await test('attribute', async () => {
    await render('attribute')
    const parse = async () => JSON.parse((await read()).submitted[0])
    const initial = await parse()
    assert.deepEqual(initial.values, ['bj', 'sf'])
    await render('attribute', { prune: 1 })
    const pruned = await parse()
    assert.deepEqual(pruned.values, ['sf'])
    await render('attribute', { prune: 2 })
    assert.deepEqual((await read()).submitted, [])
    await render('attribute')
    await open()
    await press('End')
    await press('Enter')
    const changed = await parse()
    assert.deepEqual(changed, { field: 'stage', operator: 'is', values: [] })
    await open(1)
    await press('End')
    await press('Enter')
    await open(2)
    await press('End')
    await press('Enter')
    await press('Escape')
    const final = await parse()
    assert.deepEqual(final, { field: 'stage', operator: 'not', values: ['test'] })
    await page.locator('form').evaluate((form) => form.reset())
    await settle()
    assert.deepEqual(await parse(), initial)
    return { initial, pruned, changed, final, reset: true }
  })
  await test('searchAndComposition', async () => {
    await render('search', { loading: true })
    await open()
    await press('Enter')
    const loading = await read()
    assert.equal(loading.status, 'Loading')
    assert.ok(!loading.changes.length && !loading.active && loading.open)
    await render('search')
    await cdp.send('Input.imeSetComposition', { text: '北', selectionStart: 1, selectionEnd: 1 })
    const input = page.locator('.au-pick-find input')
    await input.dispatchEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      isComposing: true,
      bubbles: true,
      cancelable: true,
    })
    await input.dispatchEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      keyCode: 229,
      bubbles: true,
      cancelable: true,
    })
    const composing = await read()
    assert.ok(!composing.changes.length && composing.open)
    await cdp.send('Input.insertText', { text: '北京' })
    await settle()
    const filtered = await read()
    assert.equal(filtered.active, '北京')
    assert.equal(filtered.rows, 1)
    assert.equal(filtered.queries.at(-1), '北京')
    await press('Enter')
    const result = await read()
    assert.deepEqual(result.changes, ['bj'])
    return {
      loading: loading.status,
      preedit: composing.queries,
      queries: result.queries,
      chosen: result.changes,
    }
  })
  await cdp.send('HeapProfiler.enable')
  async function sample(cycles) {
    await delay(150)
    await cdp.send('HeapProfiler.collectGarbage')
    await cdp.send('HeapProfiler.collectGarbage')
    const { documents, nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters')
    const { usedSize } = await cdp.send('Runtime.getHeapUsage')
    const result = {
      cycles,
      documents,
      nodes,
      jsEventListeners,
      usedHeapBytes: usedSize,
      ...(await page.evaluate(() => ({
        retainedCallbacks: window.picker.retained(),
        liveElements: document.querySelectorAll('*').length,
        openLayers: document.querySelectorAll('.au-pick-popup,:popover-open').length,
        mountedElements: document.querySelector('main').childElementCount,
      }))),
    }
    report.memory.push(result)
    console.log(result)
  }
  await page.evaluate((n) => window.picker.cycles(n), report.parameters.warmup)
  await sample(0)
  for (let batch = 1; batch <= report.parameters.batches; batch++) {
    await page.evaluate((n) => window.picker.cycles(n), report.parameters.cyclesPerBatch)
    await sample(batch * report.parameters.cyclesPerBatch)
  }
  const [baseline, ...rest] = report.memory
  for (const key of ['documents', 'nodes', 'jsEventListeners', 'liveElements', 'usedHeapBytes']) {
    const delta = rest.at(-1)[key] - baseline[key]
    report.delta ??= {}
    report.delta[key] = delta
    if (key !== 'usedHeapBytes' && rest.every((entry, i) => entry[key] > report.memory[i][key]))
      report.errors.push('Inspect sustained growth: ' + key)
  }
  if (report.memory.some((s) => s.openLayers || s.mountedElements || s.retainedCallbacks))
    report.errors.push('Residual layers or DOM after GC')
  await cdp.detach()
} catch (e) {
  report.errors.push(e.message)
} finally {
  try {
    await context?.close()
  } catch (e) {
    report.errors.push(e.message)
  }
  for (const ms of [300, 1000]) {
    await delay(ms)
    report.cleanup.push({ time: new Date().toISOString(), pids: processes(), listeners: listeners() })
  }
  if (report.cleanup.some((s) => s.listeners.length)) report.errors.push('Unexpected listening socket')
  if (report.cleanup.at(-1).pids.length) report.errors.push('Profile still active')
  else await rm(profile, { recursive: true, force: true })
  report.pass = report.errors.length === 0 && report.requests.length === 0
  await writeFile(join(out, 'picker.json'), JSON.stringify(report, null, 2) + '\n')
  console.log({
    pass: report.pass,
    errors: report.errors,
    requests: report.requests,
    cleanup: report.cleanup,
  })
  if (!report.pass) process.exitCode = 1
}
