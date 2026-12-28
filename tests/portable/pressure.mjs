// npm run test:character-pressure [-- --quick], after build and preview:offline.
// Sample the offline host with a current pack plus a near-limit candidate.
// Only our own headless profile is attached. No server, snapshot or user files.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, basename, resolve } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { encodeCharacterPack, MAX_PACK_BYTES } from '../../packages/characters/dist/index.js'

const rounds = process.argv.includes('--quick') ? 2 : 30
const shell = process.env.AU_HEADLESS_SHELL
if (shell) assert.match(basename(shell), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
const { light, dark } = JSON.parse(await readFile('skills/aurelia-theme/scripts/sample.json', 'utf8'))
delete light.radius
delete dark.radius
function sample(id, carry) {
  const portrait = { width: 512, height: 512, pixels: new Uint8Array(512 * 512 * 4) }
  const clip = {
    width: 256,
    height: 256,
    frames: 63,
    fps: 10,
    palette: new Uint8Array(1024),
    indices: new Uint8Array(256 * 256 * 63),
  }
  // A small two-tone stamp. Distinct frames, dimensions near the format limit.
  clip.palette.set([68, 124, 98, 255], 4)
  clip.palette.set([60, 95, 130, 255], 8)
  for (let y = 180; y < 332; y++)
    for (let x = 180; x < 332; x++) portrait.pixels.set([68, 124, 98, 255], 4 * (y * 512 + x))
  for (let n = 0; n < 63; n++)
    for (let y = 90; y < 166; y++) {
      const start = (n * 256 + y) * 256 + 90
      clip.indices.fill(1 + (n % 2), start, start + 76)
    }
  // Retain a container-2 baseline. The second payload uses the extra
  // table and a short independently indexed lift, still inside 16 MiB.
  const chibi = { idle: clip, hello: clip }
  if (carry) chibi.lift = { ...clip, frames: 2, indices: clip.indices.slice(0, 2 * 256 * 256) }
  return encodeCharacterPack({
    manifest: {
      format: 'aurelia.character',
      schema: { major: 1, minor: carry ? 2 : 1 },
      publisher: 'pressure',
      id,
      version: '1.0.0',
      name: [id, id],
      author: 'Synthetic',
      license: 'private-preview',
      required: ['palette.v1'],
      optional: ['portrait.v1', 'armor.v1', 'motion.v1', ...(carry ? ['carry.v1'] : [])],
      appearance: { light, dark, radiusPx: 9, motif: 'leaf' },
    },
    assets: { chibi: portrait, classic: portrait, mecha: portrait, 'mecha-chibi': portrait },
    motion: { chibi, classic: { idle: clip } },
  })
}
const profile = await mkdtemp(join(tmpdir(), 'au-character-pressure-'))
const own = () =>
  process.platform === 'win32'
    ? []
    : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((l) => l.includes('--user-data-dir=' + join(profile, 'browser')))
        .map((l) => Number(l.trim().split(/\s+/)[0]))
const samples = [],
  times = [],
  errors = []
let context, session, measuring
const rounded = (n) => Math.round(n * 100) / 100
const mib = (n) => rounded(n / 1024 / 1024)
let peak = 0,
  peakJS = 0
async function measure(phase) {
  if (phase) await session.send('HeapProfiler.collectGarbage')
  const usage = await session.send('Runtime.getHeapUsage')
  assert.ok(Number.isFinite(usage.backingStorageSize))
  peak = Math.max(peak, usage.backingStorageSize)
  peakJS = Math.max(peakJS, usage.usedSize)
  if (phase)
    samples.push({ phase, storageMiB: mib(usage.backingStorageSize), jsMiB: mib(usage.usedSize) })
}
try {
  const files = []
  const sizes = []
  for (const key of ['harbor', 'mountain']) {
    files.push(join(profile, key + '.aur'))
    const bytes = sample(key, key === 'mountain')
    assert.ok(bytes.byteLength > 0.975 * MAX_PACK_BYTES && bytes.byteLength <= MAX_PACK_BYTES)
    sizes.push(bytes.byteLength)
    await writeFile(files.at(-1), bytes)
  }
  context = await chromium.launchPersistentContext(join(profile, 'browser'), {
    executablePath: shell,
    headless: true,
    offline: true,
    viewport: { width: 1440, height: 992 },
    serviceWorkers: 'block',
  })
  console.log(
    new Date().toISOString(),
    process.pid,
    profile,
    own(),
    context.browser().version(),
    'offline pipe',
  )
  const page = context.pages()[0]
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!/^(?:file|data|blob):/.test(r.url())) errors.push('unexpected request')
  })
  session = await context.newCDPSession(page)
  await page.goto(pathToFileURL(resolve('artifacts/preview/index.html')).href + '#/home')
  await page.locator('.journal-editor textarea').fill('retain this draft')
  const pane = page.locator('.wardrobe-drawer[open]'),
    active = page.locator('.site-local-pet')
  const b = (name) => pane.getByRole('button', { name, exact: true })
  const ready = () => pane.locator('input[type=file]:not(:disabled)').waitFor({ state: 'attached' })
  const mark = (name) =>
    page.evaluate((step) => {
      performance.mark(step)
    }, name)
  async function open() {
    await mark('open')
    await page.locator('.open-packs').click()
    await ready()
  }
  async function review(i) {
    await mark('review')
    const start = performance.now()
    await pane.locator('input[type=file]').setInputFiles(files[i])
    await pane.locator('.wardrobe-try canvas.au-companion-pixels').waitFor()
    times.push(rounded(performance.now() - start))
    assert.equal(await pane.locator('.au-companion-indexed').count(), 0)
  }
  async function apply() {
    await mark('apply')
    await b('安装并应用').click()
    await pane.waitFor({ state: 'detached' })
    await active.locator('canvas.au-companion-pixels').waitFor()
  }
  async function remove(key) {
    await mark('remove')
    await pane
      .locator('.wardrobe-record')
      .filter({ hasText: key })
      .getByRole('button', { name: '卸载' })
      .click()
    await b('确定').click()
    await pane.locator('.wardrobe-record').filter({ hasText: key }).waitFor({ state: 'detached' })
    await ready()
  }
  await open()
  await measure('baseline')
  await page.evaluate(() => {
    window.longTasks = []
    window.observer = new PerformanceObserver((entries) => {
      for (const e of entries.getEntries()) {
        const phase = performance
          .getEntriesByType('mark')
          .filter((m) => m.startTime <= e.startTime)
          .at(-1)?.name
        window.longTasks.push({ phase, ms: e.duration })
      }
    })
    window.observer.observe({ type: 'longtask' })
  })
  let stop = false
  const sampler = (async () => {
    while (!stop) {
      await pause(45)
      if (!stop) await measure()
    }
  })()
  measuring = async () => {
    stop = true
    await sampler
  }
  await review(0)
  await apply()
  await open()
  await mark('collect')
  await measure('installed')
  for (let i = 1; i <= rounds; i++) {
    await review(1)
    if (i === 1) {
      await mark('collect')
      await measure('with candidate')
    }
    if (i === 1 || i === rounds) {
      await pane.getByText('本次允许播放此版本的动作', { exact: true }).click()
      await pane.locator('canvas.au-companion-indexed[data-clip=idle]').waitFor()
    }
    await mark('cancel')
    await b('取消预览').click()
    await pane.locator('.wardrobe-try').waitFor({ state: 'detached' })
    if (i % 10 === 0 || i === rounds) {
      await page.keyboard.press('Escape')
      await pane.waitFor({ state: 'detached' })
      await open()
      await mark('collect')
      await measure('after ' + i + ' cancels')
    }
  }
  await review(1)
  await pane.getByText('本次允许播放此版本的动作', { exact: true }).click()
  await apply()
  const trial = page.locator('dialog.pet-trial[open]')
  const enter = active.getByRole('button', { name: '试试拖动' })
  const inline = active.locator('.au-companion[data-placement=inline]')
  // Both proportions have idle frames, but this fixture only gives Chibi
  // a lift pose. Check the default first, then opt into the draggable track.
  await inline.locator('.au-companion-indexed[data-clip=idle]').waitFor()
  assert.equal(await inline.getAttribute('data-variant'), 'classic')
  assert.equal(await enter.count(), 0)
  await open()
  assert.ok(await pane.getByRole('radio', { name: '标准', exact: true }).isChecked())
  await pane.getByRole('radio', { name: 'Q 版', exact: true }).click()
  await page.keyboard.press('Escape')
  await pane.waitFor({ state: 'detached' })
  await inline.locator('.au-companion-indexed[data-clip=idle]').waitFor()
  assert.equal(await inline.getAttribute('data-variant'), 'chibi')
  const trialRounds = Math.min(12, rounds)
  for (let i = 0; i < trialRounds; i++) {
    await mark('trial')
    await enter.click()
    await trial.locator('canvas[data-clip=idle]').waitFor()
    assert.equal(await inline.locator('.au-companion-indexed').count(), 0)
    const r = await trial.locator('.au-companion-figure').boundingBox()
    await page.mouse.move(r.x + r.width * 0.4, r.y + r.height / 2)
    await page.mouse.down()
    await page.mouse.move(630, 390, { steps: 5 })
    await trial.locator('canvas[data-clip=lift]').waitFor()
    if (i % 2) await page.keyboard.press('Escape')
    await page.mouse.up()
    await page.keyboard.press('Escape')
    await trial.waitFor({ state: 'detached' })
    await inline.locator('.au-companion-indexed[data-clip=idle]').waitFor()
    assert.equal(await active.locator('.au-companion-indexed').count(), 1)
    if (i === 0 || i === trialRounds - 1) await measure('after ' + (i + 1) + ' trials')
  }
  await open()
  await remove('harbor')
  await remove('mountain')
  await page.keyboard.press('Escape')
  await pane.waitFor({ state: 'detached' })
  await open()
  assert.equal(await pane.locator('.wardrobe-record').count(), 0)
  assert.equal(await page.locator('.au-companion-atlas, .au-companion-pixels').count(), 0)
  assert.equal(await page.locator('.journal-editor textarea').inputValue(), 'retain this draft')
  await pause(190)
  await measuring()
  await measure('removed')
  const longTasks = await page.evaluate(() => {
    window.observer.disconnect()
    return window.longTasks
  })
  const sorted = times.slice(1).sort((a, b) => a - b)
  console.log(
    JSON.stringify({
      size: sizes[1],
      sizes,
      trialRounds,
      rounds,
      samples,
      peakObservedStorageMiB: mib(peak),
      peakObservedJSMiB: mib(peakJS),
      reviewMs: {
        p50: sorted[Math.floor(sorted.length / 2)],
        p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
      },
      longTasks: {
        count: longTasks.length,
        maxMs: Math.max(...longTasks.map((x) => x.ms), 0),
        samples: longTasks.slice(0, 12),
      },
    }),
  )
  assert.deepEqual(errors, [])
  // A full pack retained after explicit teardown is a regression. This limit
  // covers only the browser's reported backing storage, not all JS or GPU memory.
  assert.ok(samples.at(-1).storageMiB - samples[0].storageMiB < 8, 'A payload may still be retained')
  console.log('PASS near-limit v2 and v3 packs, preview, grab, interrupt, remove, draft, backing storage')
} finally {
  try {
    await measuring?.()
  } finally {
    await session?.detach().catch(() => {})
    await context?.close()
    for (const ms of [200, 470]) {
      await pause(ms)
      assert.deepEqual(own(), [])
    }
    await rm(profile, { recursive: true, force: true })
  }
}
