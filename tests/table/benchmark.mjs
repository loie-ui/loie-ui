import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { arch, cpus, platform, tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { gzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { setTimeout as pause } from 'node:timers/promises'

const require = createRequire(import.meta.url)
const root = fileURLToPath(new URL('../../', import.meta.url))
const keep = process.argv.includes('--snapshots')
const output = join(root, 'artifacts', 'table')
const shell = process.env.AU_HEADLESS_SHELL
if (shell && !/^(chrome-headless-shell|headless_shell)(\.exe)?$/.test(basename(shell)))
  throw new Error('AU_HEADLESS_SHELL must be a standalone headless shell')
const bundle = await build({
  absWorkingDir: root,
  entryPoints: ['tests/table/fixture.tsx'],
  outdir: output,
  bundle: true,
  write: false,
  minify: true,
  keepNames: true,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
})
const styles = bundle.outputFiles.find((file) => file.path.endsWith('.css')).text
const report = {
  environment: {
    platform: platform(),
    arch: arch(),
    processor: cpus()[0].model,
    react: require('react/package.json').version,
    playwright: require('playwright/package.json').version,
  },
  parameters: {
    viewport: [1200, 480],
    rowHeight: 40,
    columnWidth: 140,
    overscan: 4,
    scrollSteps: 24,
    runs: 5,
  },
  tests: [],
  timing: {},
  memory: [],
}

async function correctness(page) {
  const status = () => page.evaluate(() => window.fixture.status())
  const apply = (type) => page.evaluate((type) => window.fixture.action(type), type)
  const scroll = (x, y) => page.evaluate(([x, y]) => window.fixture.scroll(x, y), [x, y])
  function check(s, w, n) {
    assert.equal(s.width, 1200)
    assert.equal(s.height, 480)
    assert.deepEqual(s.fixedAt, [44, 184, 1060])
    assert.equal(s.aligned, true)
    assert.equal(s.ids.length, new Set(s.ids).size)
    assert.ok(
      s.ids.length <= s.onScreen.length + 2 * 4 + 1,
      'Row window grew beyond overscan and one retained focus row',
    )
    assert.ok(s.onScreen.length >= 12 && s.onScreen.length <= 13)
    assert.equal(s.total, n)
    if (w === 60) assert.ok(s.columnCount < 22, 'Column window was not virtualized')
  }
  for (const virtual of [false, true]) {
    await page.evaluate(async (v) => {
      window.fixture.dataset(1000, 10, v)
      await window.fixture.mount()
    }, virtual)
    const expected = Array.from({ length: 1000 }, (_, i) => i).sort(
      (a, b) => ((a * 7919 + 13) % 1000) - ((b * 7919 + 13) % 1000),
    )
    const verify = async (order) => {
      const s = await status()
      assert.equal(s.total, order.length)
      assert.equal(s.aligned, true)
      const initial = order.slice(0, virtual ? 16 : order.length)
      assert.deepEqual(
        s.ids,
        virtual && !initial.includes(1) && order.includes(1) ? [...initial, 1] : initial,
      )
      if (virtual) {
        for (const portion of [0.5, 1]) {
          await scroll(0, portion)
          const st = await status()
          const start = Math.floor(st.y / 40)
          assert.deepEqual(st.onScreen, order.slice(start, start + st.onScreen.length))
          assert.ok(st.onScreen.length >= 12)
        }
        await scroll(0, 0)
      } else assert.equal(s.ids.length, order.length)
    }
    for (const id of [0, 1]) await page.locator('tr[data-row-key="' + id + '"] input').check()
    assert.deepEqual((await status()).selected, [0, 1])
    assert.equal((await status()).checked, true)
    await apply('sort')
    await verify(expected)
    await apply('sort')
    await verify(expected.reverse())
    await apply('filter')
    await verify(expected.filter((id) => id % 2 === 0))
    await apply('clear')
    await verify(expected)
    await apply('sort')
    assert.deepEqual((await status()).selected, [0, 1])
    await page.evaluate(() => window.fixture.dispose())
    report.tests.push('1k select/sort/filter/restore virtual=' + virtual)
  }
  for (const [n, w] of [
    [10000, 10],
    [100000, 10],
    [10000, 60],
  ]) {
    await page.evaluate(
      async ([n, w]) => {
        window.fixture.dataset(n, w, true)
        await window.fixture.mount()
      },
      [n, w],
    )
    let maxRows = 0,
      maxCells = 0
    for (const [x, y] of [
      [0, 0],
      [0.5, 0.5],
      [1, 1],
      [0, 0.5],
      [1, 0.5],
      [0, 0],
    ]) {
      await scroll(x, y)
      const s = await status()
      check(s, w, n)
      assert.equal(s.onScreen[0], Math.floor(s.y / 40))
      assert.ok(s.onScreen.every((id, i) => !i || id === s.onScreen[i - 1] + 1))
      if (y === 1) assert.equal(s.onScreen.at(-1), n - 1)
      maxRows = Math.max(maxRows, s.ids.length)
      maxCells = Math.max(maxCells, s.columnCount)
    }
    if (w === 60) {
      await scroll(0.5, 0.5)
      await apply('sort')
      await apply('filter')
      const s = await status()
      check(s, w, n / 2)
      assert.ok(s.onScreen.every((id) => id % 2 === 0))
      await apply('clear')
      await apply('sort')
      await apply('sort')
      await scroll(0, 0)
      const first = page.locator('tr[data-row-key="0"] input')
      await page.locator('.au-table-filter select').focus()
      await page.keyboard.press('Tab')
      assert.equal(
        await first.evaluate((e) => e === document.activeElement && e.matches(':focus-visible')),
        true,
      )
      await page.keyboard.press('Space')
      await scroll(0.5, 0.5)
      assert.equal(await first.evaluate((e) => e === document.activeElement), true)
      const baseline = await status()
      const themes = await page.evaluate(() => window.fixture.themeNames)
      let combinations = 0
      for (const theme of themes)
        for (const mode of ['light', 'dark'])
          for (const locale of ['zh-CN', 'en-US']) {
            await page.evaluate((args) => window.fixture.appearance(...args), [theme, mode, locale])
            const st = await status()
            check(st, w, n)
            assert.equal(st.locale, locale)
            assert.equal(st.theme, theme)
            assert.equal(st.mode, mode)
            assert.equal(st.checkLabel, locale === 'zh-CN' ? '全选筛选结果' : 'Select all filtered rows')
            assert.equal(st.y, baseline.y)
            assert.equal(st.x, baseline.x)
            assert.deepEqual(st.selected, [0])
            combinations++
          }
      await scroll(0, 0)
      await page.keyboard.press('Shift+Tab')
      assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT')
      report.tests.push(
        combinations + ' theme × mode × locale combinations, Tab, Space, focus retention & Shift+Tab',
      )
    }
    report.tests.push({ rows: n, cols: w, maxRows, maxCells })
    await page.evaluate(() => window.fixture.dispose())
  }
}
async function responsive(page) {
  for (const [virtual, selectable] of [
    [false, true],
    [true, true],
    [true, false],
  ]) {
    await page.evaluate((args) => window.fixture.responsiveMount(...args), [virtual, selectable])
    const resize = (width) => page.evaluate((w) => window.fixture.resize(w), width)
    const scroll = (x) => page.evaluate((x) => window.fixture.scroll(x, 0), x)
    const action = page.getByRole('button', { name: 'Edit 0', exact: true })
    const inspect = () =>
      page.evaluate(() => {
        const v = document.querySelector('.au-table-scroll')
        const rect = v.getBoundingClientRect()
        const button = v.querySelector('tbody tr[data-row-key="0"] button')
        const b = button.getBoundingClientRect()
        const pinned = [...v.querySelectorAll('th[data-column][data-fixed]')]
        const check = v.querySelector('tbody tr[data-row-key="0"] .au-table-check')
        const x = (el) => Math.round(el.getBoundingClientRect().x - rect.x)
        return {
          width: v.clientWidth,
          released: v.parentElement.hasAttribute('data-pins-released'),
          fixed: pinned.map(x),
          columns: [...v.querySelectorAll('th[data-column]')].map((h) => h.textContent),
          aligned: [...v.querySelectorAll('tbody tr[data-row-key="0"] td[data-column]')].every(
            (td) => x(td) === x(v.querySelector('th[data-column="' + td.dataset.column + '"]')),
          ),
          focused: button === document.activeElement,
          check: check ? x(check) : null,
          buttonVisible: document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === button,
          first: x(v.querySelector('th[data-column="0"]')),
          last: x(v.querySelector('th[data-column="11"]')),
        }
      })
    const initial = await inspect()
    const checkWidth = selectable ? 44 : 0
    const threshold = 3 * 140 + checkWidth + 128
    assert.deepEqual(initial.fixed, [checkWidth, checkWidth + 140, 1060])
    await action.focus()
    await resize(threshold)
    const exact = await inspect()
    assert.equal(exact.released, false)
    assert.deepEqual(exact.fixed, [checkWidth, checkWidth + 140, threshold - 140])
    await resize(threshold - 1)
    const under = await inspect()
    assert.equal(under.released, true)
    assert.equal(under.focused, true)
    assert.equal(under.buttonVisible, true)
    await resize(320)
    const narrow = await inspect()
    assert.equal(narrow.width, 320)
    assert.equal(narrow.focused, true)
    assert.equal(narrow.buttonVisible, true)
    assert.deepEqual(narrow.fixed, [])
    assert.deepEqual(narrow.columns, initial.columns)
    await scroll(0)
    const left = await inspect()
    assert.equal(left.first, checkWidth)
    assert.ok(left.last > 320)
    assert.equal(left.aligned, true)
    assert.equal(left.buttonVisible, false)
    await scroll(1)
    const end = await inspect()
    assert.ok(end.first < 0)
    assert.equal(end.check, selectable ? 0 : null)
    assert.equal(end.last, 180)
    assert.equal(end.buttonVisible, true)
    assert.equal(end.aligned, true)
    await action.click({ timeout: 2500 })
    assert.equal(await action.getAttribute('data-clicked'), 'yes')
    await resize(1200)
    const restored = await inspect()
    assert.equal(restored.released, false)
    assert.equal(restored.focused, true)
    assert.equal(restored.buttonVisible, true)
    assert.equal(restored.aligned, true)
    assert.deepEqual(restored.fixed, initial.fixed)
    assert.deepEqual(restored.columns, initial.columns)
    await page.evaluate(() => window.fixture.dispose())
    report.tests.push({
      responsive: true,
      virtual,
      selectable,
      widths: [threshold, threshold - 1, 320, 1200],
    })
  }
}
const quantile = (a, q) => [...a].sort((a, b) => a - b)[Math.floor((a.length - 1) * q)]
const summary = (a) => ({
  min: Math.min(...a),
  median: quantile(a, 0.5),
  max: Math.max(...a),
})
async function performanceSamples(page) {
  for (const [n, w] of [
    [1000, 10],
    [10000, 10],
    [100000, 10],
    [10000, 60],
  ]) {
    await page.evaluate(
      ([n, w]) => {
        window.fixture.dataset(n, w, true)
      },
      [n, w],
    )
    const sample = () => page.evaluate(() => window.fixture.sample())
    await sample()
    const runs = []
    for (let i = 0; i < 5; i++) runs.push(await sample())
    const metrics = Object.fromEntries(
      ['mountMs', 'selectMs', 'sortMs', 'filterMs', 'themeMs'].map((k) => [
        k,
        summary(runs.map((r) => r[k])),
      ]),
    )
    const frames = runs.flatMap((r) => r.intervals)
    const stats = {
      ...metrics,
      frameP95Ms: quantile(frames, 0.95),
      intervalsAbove25Ms: frames.filter((i) => i > 25).length,
    }
    console.log(n + 'x' + w, stats)
    report.timing[n + 'x' + w] = { ...stats, runs }
  }
}

async function capture(page, cdp, cycles) {
  await page.evaluate(() => window.fixture.settled())
  await cdp.send('HeapProfiler.collectGarbage')
  const before = await cdp.send('Runtime.getHeapUsage')
  const counters = await cdp.send('Memory.getDOMCounters')
  const chunks = []
  const accept = ({ chunk }) => chunks.push(chunk)
  cdp.on('HeapProfiler.addHeapSnapshotChunk', accept)
  try {
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false })
  } finally {
    cdp.off('HeapProfiler.addHeapSnapshotChunk', accept)
  }
  const raw = chunks.join('')
  if (keep) await writeFile(join(output, 'cycle-' + cycles + '.heapsnapshot.gz'), gzipSync(raw))
  const { snapshot, nodes, strings } = JSON.parse(raw)
  const { node_fields: fields, node_types: types } = snapshot.meta
  const type = fields.indexOf('type'),
    name = fields.indexOf('name'),
    detached = fields.indexOf('detachedness')
  assert.ok(detached >= 0)
  let mediaQuerySets = 0,
    detachedNative = 0,
    leases = 0
  for (let n = 0; n < nodes.length; n += fields.length) {
    const kind = types[type][nodes[n + type]]
    if (kind === 'native' && strings[nodes[n + name]] === 'blink::MediaQuerySet') mediaQuerySets++
    if (kind === 'native' && nodes[n + detached] === 2) detachedNative++
    if (kind === 'object' && strings[nodes[n + name]] === 'TableCycleLease') leases++
  }
  return {
    cycles,
    heapBytes: before.usedSize,
    ...counters,
    mediaQuerySets,
    detachedNative,
    leases,
  }
}
async function memory(page, cdp) {
  await cdp.send('HeapProfiler.enable')
  await page.evaluate(async () => {
    window.fixture.dataset(10000, 60, true)
    await window.fixture.mount()
  })
  const witness = await capture(page, cdp, -1)
  assert.ok(witness.leases > 0, 'Heap sentinel missing while mounted')
  await page.evaluate(async () => {
    window.fixture.dispose()
    for (let i = 0; i < 3; i++) await window.fixture.cycle()
  })
  for (let batch = 0; batch <= 3; batch++) {
    if (batch)
      await page.evaluate(async () => {
        for (let i = 0; i < 10; i++) await window.fixture.cycle()
      })
    const result = await capture(page, cdp, batch * 10)
    console.log('heap', result)
    report.memory.push(result)
    assert.equal(result.leases, 0, 'Retained table callback after unmount')
  }
  for (const key of ['nodes', 'jsEventListeners', 'detachedNative']) {
    assert.ok(
      !report.memory.slice(1).every((s, i) => s[key] > report.memory[i][key]),
      'Sustained growth in ' + key + '; rerun with --snapshots and inspect retainer paths',
    )
  }
}
// A second blank document intentionally has no styles or React code. Blink
// can retain its own UA media-query records while styling a <thead>. Keep
// this counter visible alongside a native control instead of equating it
// with a retained component or event listener.
async function nativeControl(context) {
  const page = await context.newPage()
  try {
    const cdp = await context.newCDPSession(page)
    await cdp.send('HeapProfiler.enable')
    const measure = async () => {
      const chunks = []
      const receive = ({ chunk }) => chunks.push(chunk)
      cdp.on('HeapProfiler.addHeapSnapshotChunk', receive)
      try {
        await cdp.send('HeapProfiler.collectGarbage')
        await cdp.send('HeapProfiler.takeHeapSnapshot', {
          reportProgress: false,
        })
      } finally {
        cdp.off('HeapProfiler.addHeapSnapshotChunk', receive)
      }
      const { snapshot, nodes, strings } = JSON.parse(chunks.join(''))
      const fields = snapshot.meta.node_fields
      const name = fields.indexOf('name')
      let count = 0
      for (let i = 0; i < nodes.length; i += fields.length)
        if (strings[nodes[i + name]] === 'blink::MediaQuerySet') count++
      return count
    }
    const results = { initial: await measure() }
    for (const kind of ['tbody', 'thead']) {
      await page.evaluate(async (kind) => {
        for (let i = 0; i < 10; i++) {
          const element = document.createElement('table')
          element.innerHTML =
            kind === 'thead'
              ? '<thead><tr><th>ID</th></tr></thead>'
              : '<tbody><tr><td>ID</td></tr></tbody>'
          document.body.appendChild(element)
          for (const direction of ['ltr', 'rtl', 'ltr']) {
            element.dir = direction
            void element.offsetHeight
            await new Promise(requestAnimationFrame)
          }
          element.remove()
        }
      }, kind)
      results['after10' + kind] = await measure()
    }
    console.log('Blink media-query controls', results)
    report.nativeMediaQueryControl = results
    await cdp.detach()
  } finally {
    await page.close()
  }
}
const tmp = await mkdtemp(join(tmpdir(), 'au-table-'))
const profile = join(tmp, 'profile')
let browser
function ownProcesses() {
  if (platform() === 'win32') return []
  return execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
    .split('\n')
    .filter((l) => l.includes(profile) && l.includes('headless'))
    .map((l) => l.trim().split(/\s+/)[0])
}
try {
  await mkdir(output, { recursive: true })
  browser = await chromium.launchPersistentContext(profile, {
    executablePath: shell,
    headless: true,
    offline: true,
    viewport: { width: 1280, height: 800 },
    acceptDownloads: false,
  })
  console.log(
    'Start',
    new Date().toISOString(),
    'isolated profile',
    profile,
    'PIDs',
    ownProcesses(),
    'pipe only, no listening server',
  )
  const page = browser.pages()[0]
  const cdp = await browser.newCDPSession(page)
  report.environment.browser = (await cdp.send('Browser.getVersion')).product
  const problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(msg.text())
  })
  await page.addStyleTag({
    content: '*{box-sizing:border-box}body{margin:0}' + styles,
  })
  await page.addScriptTag({ content: bundle.outputFiles.find((file) => file.path.endsWith('.js')).text })
  await correctness(page)
  await responsive(page)
  console.log(report.tests)
  if (!process.argv.includes('--quick')) {
    await performanceSamples(page)
    await memory(page, cdp)
    await nativeControl(browser)
  }
  assert.deepEqual(problems, [])
  await cdp.detach()
  const result = join(output, process.argv.includes('--quick') ? 'smoke.json' : 'benchmark.json')
  await writeFile(result, JSON.stringify(report, null, 2) + '\n')
  console.log('PASS', result)
} finally {
  await browser?.close()
  await pause(300)
  const first = ownProcesses()
  await pause(950)
  const second = ownProcesses()
  console.log('Remaining profile processes', first, second)
  assert.deepEqual(second, [])
  await rm(tmp, { recursive: true, force: true })
}
