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
const { outputFiles } = await build({
  absWorkingDir: root,
  tsconfig: 'tsconfig.json',
  entryPoints: ['tests/stress/fixture.tsx'],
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
  tests: {},
  memory: [],
  errors: [],
  requests: [],
  cleanup: [],
}
await mkdir(out, { recursive: true })
const profile = await mkdtemp(join(tmpdir(), 'au-stress-'))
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
  const run = async (op, arg) => page.evaluate(([op, arg]) => window.stress[op](arg), [op, arg])
  async function test(name, fn) {
    try {
      report.tests[name] = await fn()
    } catch (e) {
      report.errors.push(name + ': ' + e.message)
    } finally {
      await run('reset')
    }
    console.log(name, report.tests[name] ?? report.errors.at(-1))
  }
  for (const name of [
    'simultaneous',
    'simultaneousPopover',
    'dialogs',
    'choices',
    'longList',
    'markdown',
    'stream',
    'backlog',
    'interrupt',
  ]) {
    await test(name, () => run(name))
  }
  await test('nativeEscape', async () => {
    await run('nested')
    const states = []
    for (const [count, focus] of [
      [2, '.au-bubble'],
      [2, '#inner'],
      [1, '#outer'],
      [0, '#before'],
    ]) {
      if (states.length) await page.keyboard.press('Escape')
      try {
        await page.waitForFunction(
          ([n, selector]) =>
            document.querySelectorAll('dialog[open]').length === n &&
            document.activeElement.matches(selector),
          [count, focus],
          { timeout: 1800 },
        )
      } catch {
        const actual = await page.evaluate(() => ({
          count: document.querySelectorAll('dialog[open]').length,
          focus: document.activeElement.id || document.activeElement.className,
        }))
        throw Error(
          'After ' +
            states.length +
            ' Escape presses: expected ' +
            JSON.stringify({ count, focus }) +
            ' got ' +
            JSON.stringify(actual),
        )
      }
      states.push({ count, focus })
    }
    return states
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
      ...(await run('inspect')),
    }
    report.memory.push(result)
    console.log(result)
  }
  await run('cycles', 5)
  await sample(0)
  const batchSize = Math.max(25, report.tests.dialogs?.combinations ?? 0)
  for (let batch = 1; batch <= 4; batch++) {
    await run('cycles', batchSize)
    await sample(batch * batchSize)
  }
  const [baseline, ...rest] = report.memory
  for (const key of ['documents', 'nodes', 'jsEventListeners', 'liveElements', 'usedHeapBytes']) {
    const delta = rest.at(-1)[key] - baseline[key]
    report.delta ??= {}
    report.delta[key] = delta
    if (key !== 'usedHeapBytes' && rest.every((entry, i) => entry[key] > report.memory[i][key]))
      report.errors.push('Inspect sustained growth: ' + key)
  }
  if (report.memory.some((s) => s.openLayers || s.intervals || s.retainedCallbacks || s.mountedElements))
    report.errors.push('Residual layers, timers, DOM or callback after GC')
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
  await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n')
  console.log({
    pass: report.pass,
    errors: report.errors,
    requests: report.requests,
    cleanup: report.cleanup,
  })
  if (!report.pass) process.exitCode = 1
}
