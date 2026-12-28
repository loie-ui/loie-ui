// node tests/theme-app/check.mjs — consumer exercise against the current source tree, no npm install.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build, stop } from 'esbuild'
import { chromium } from 'playwright'

const root = fileURLToPath(new URL('../../', import.meta.url))
const shell = process.env.AU_HEADLESS_SHELL
if (shell) assert.match(basename(shell), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
const cli = join(root, 'skills/aurelia-theme/scripts/theme.mjs')
const temp = mkdtempSync(join(tmpdir(), 'au-theme-app-'))
const profile = join(temp, 'browser')
const id = 'alpine-rail'
const source = join(temp, 'aurelia-themes', id)
const generated = join(source, 'generated')
const read = (file) => readFileSync(file, 'utf8')
const node = (...args) =>
  execFileSync(process.execPath, args, { cwd: temp, encoding: 'utf8', stdio: 'pipe', timeout: 30000 })
const run = (command, name = id) => node(cli, command, name, '--app')

function authorPack() {
  run('init')
  const spec = join(source, 'theme.json')
  const pack = JSON.parse(read(spec))
  assert.equal(pack.id, id)
  Object.assign(pack, {
    labels: ['雪岭专列', 'Alpine Rail'],
    gem: ['#f1ffff', '#33afd0', '#094063'],
    frame: 'M18 3H46L61 18V45L46 60H18L3 45V18Z',
    glyph: 'M17 41L27 22L31 29L37 18L47 41ZM27 30L24 36L27 34L30 36Z',
    charm: 'M25 2H39L42 11H53V42L32 61L11 42V11H22Z',
    nib: 'M-5 3L-1 -4L1 0L3 -3L5 3Z',
    effect: 'crystal',
    trail: [136, -2, 2],
  })
  Object.assign(pack.light, {
    primary: '#075673',
    bg: '#e4f5ff',
    surface: '#f7feff',
    accent: '#158cad',
    soft: '#d0eef6',
    text: '#142836',
    line: '#80b4c0',
  })
  Object.assign(pack.dark, {
    primary: '#7ee8ff',
    bg: '#07162a',
    surface: '#12283d',
    accent: '#3ccdfe',
    soft: '#1c4359',
    text: '#eeffff',
    line: '#567d96',
  })
  const save = () => writeFileSync(spec, JSON.stringify(pack, null, 2))
  save()
  writeFileSync(
    join(source, 'details.css'),
    `
:scope .au-card {border: 3px double var(--au-line);display:grid;gap:12px}
:scope[data-mode="dark"] .au-card {border-color: var(--au-accent)}
:scope .au-button.au-primary {border-radius: 17px 2px;justify-self:start}
:scope .au-input {border-radius: 4px 14px}
:scope .au-check .au-switch {border-radius: 7px}
:scope .au-virtual-list [role="option"][aria-selected="true"] {border-inline-start: 4px solid var(--au-primary)}
:scope .au-charm svg {width: 40px}`,
  )
  assert.throws(() => run('init'), /existing pack/i)
  assert.deepEqual(JSON.parse(read(spec)), pack)
  assert.throws(() => run('init', 'clover'), /unique|reserved/i)
  assert.throws(() => run('check', 'missing'), /unknown/i)
  const check = JSON.parse(run('check'))
  assert.equal(check.mode, 'app')
  assert.deepEqual(check.packs, [{ id, art: 'svg' }])
  assert.ok(!existsSync(generated))
  const files = ['theme.ts', 'style.css', 'day.svg', 'night.svg']
  const snapshot = () => files.map((file) => read(join(generated, file)))
  run('sync')
  const before = snapshot()
  assert.notEqual(before[2], before[3])
  const originalNib = pack.nib
  pack.nib = 'M12'
  save()
  assert.throws(() => run('check'), /coordinate count/)
  pack.nib = originalNib
  const originalRadius = pack.light.radius
  pack.light.radius = ['9px']
  save()
  assert.throws(() => run('check'), /radius/)
  pack.light.radius = originalRadius
  const originalText = pack.dark.text
  pack.dark.text = pack.dark.surface
  save()
  assert.throws(() => run('check'), /contrast/i)
  assert.throws(() => run('sync'), /contrast/i)
  assert.deepEqual(snapshot(), before)
  pack.dark.text = originalText
  save()
  run('sync')
  assert.deepEqual(snapshot(), before)
  console.log('PASS app init, duplicate and reserved IDs, check, contrast rejection, repeatable sync')
  // Compile the unmodified old author inputs alongside a newly created
  // theme without relying on today's workspace registration or dist files.
  const frozen = join(root, 'tests/portable/fixtures/author-0.3')
  const legacy = join(temp, 'aurelia-themes', 'glowpost')
  mkdirSync(legacy)
  for (const name of ['theme.json', 'details.css']) copyFileSync(join(frozen, name), join(legacy, name))
  assert.deepEqual(
    JSON.parse(run('check', 'glowpost')).packs.map((x) => x.id),
    [id, 'glowpost'],
  )
  run('sync', 'glowpost')
  for (const name of ['theme.json', 'details.css'])
    assert.equal(read(join(frozen, name)), read(join(legacy, name)))
  assert.match(read(join(legacy, 'generated/style.css')), /--warp:/)
  assert.match(read(join(legacy, 'generated/theme.ts')), /Glowpost/)
  assert.deepEqual(snapshot(), before)
  console.log('PASS frozen author files from 0.3 regenerate alongside a new theme')
  return pack
}

async function compile() {
  // Resolve public imports from source even when an older dist is present in this workspace.
  copyFileSync(join(root, 'tests/theme-app/App.tsx'), join(temp, 'App.tsx'))
  const styles = [
    'base',
    'navigation',
    'feedback',
    'data',
    'table/style',
    'special/style',
    'motion',
    'controls',
    'picker',
    'choices',
    'workflow',
    'cursor',
    'enterprise',
    'companion/art',
    'companion/companion',
  ]
  writeFileSync(
    join(temp, 'core.css'),
    styles.map((name) => read(join(root, 'packages/ui/src', name + '.css'))).join('\n'),
  )
  writeFileSync(
    join(temp, 'index.html'),
    '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="app.css"><main></main><script src="app.js"></script>',
  )
  const react = join(root, 'packages/ui/src/index.ts')
  const themes = join(root, 'packages/themes/src/index.ts')
  const deps = join(root, 'node_modules')
  writeFileSync(
    join(temp, 'consumer.json'),
    JSON.stringify({
      extends: join(root, 'tsconfig.json'),
      include: ['App.tsx'],
      compilerOptions: {
        typeRoots: [join(deps, '@types')],
        types: ['react', 'react-dom'],
        paths: {
          '@loie-ui/react': [react],
          '@loie-ui/themes': [themes],
          'react/*': [join(deps, '@types/react/*')],
          'react-dom/*': [join(deps, '@types/react-dom/*')],
        },
      },
    }),
  )
  try {
    node(join(deps, 'typescript/bin/tsc'), '-p', 'consumer.json', '--noEmit')
  } catch (error) {
    console.error(error.stdout)
    throw error
  }
  await build({
    absWorkingDir: temp,
    entryPoints: ['App.tsx'],
    outfile: 'app.js',
    loader: { '.webp': 'file' },
    jsx: 'automatic',
    bundle: true,
    nodePaths: [deps],
    alias: {
      '@loie-ui/react/style.css': join(temp, 'core.css'),
      '@loie-ui/themes/style.css': join(root, 'packages/themes/src/style.css'),
      '@loie-ui/react': react,
      '@loie-ui/themes': themes,
    },
  })
  console.log('PASS consumer TypeScript and esbuild against packages/*/src')
}

async function verify(page, pack) {
  const errors = []
  page.setDefaultTimeout(4500)
  page.on('request', (request) => {
    if (!['file:', 'data:'].includes(new URL(request.url()).protocol)) errors.push(request.url())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  for (const file of ['day.svg', 'night.svg']) {
    await page.goto(pathToFileURL(join(generated, file)).href)
    const dimensions = await page.evaluate(({ frame, glyph }) => {
      const svg = document.documentElement
      const paths = [...svg.querySelectorAll('path')].map((p) => p.getAttribute('d'))
      return [
        svg.localName,
        svg.viewBox.baseVal.width,
        svg.viewBox.baseVal.height,
        paths.includes(frame),
        paths.includes(glyph),
      ]
    }, pack)
    assert.deepEqual(dimensions, ['svg', 2160, 720, true, true])
  }
  await page.goto(pathToFileURL(join(temp, 'index.html')).href)
  await page.waitForSelector('#system[data-au-fluid-scope]')
  const tab = page.locator('#system > .au-card button')
  await page.keyboard.press('Tab')
  assert.ok(
    await tab.evaluate(
      (el) => el.matches(':focus-visible') && parseFloat(getComputedStyle(el).outlineWidth) > 0,
    ),
  )
  const gradients = await page.locator('svg defs [id]').evaluateAll((all) => all.map((el) => el.id))
  assert.ok(gradients.length >= 6)
  assert.equal(new Set(gradients).size, gradients.length)
  const style = (selector, key) =>
    page.locator(selector).evaluate((el, key) => getComputedStyle(el).getPropertyValue(key).trim(), key)
  async function ticket(selector, mode, english) {
    const card = page.locator(selector + ' > .au-card')
    const tokens = pack[mode]
    const title = pack.labels[Number(english)]
    assert.equal(await card.getAttribute('data-pack'), id)
    assert.equal(await card.locator('h3').innerText(), title)
    assert.equal(await card.getByRole('button').innerText(), english ? 'Reserve' : '预订')
    const svg = card.getByRole('button').getByRole('img', { name: title })
    assert.equal(await svg.locator('path').first().getAttribute('d'), pack.frame)
    assert.equal(await svg.locator('path[d="' + pack.glyph + '"]').count(), 1)
    assert.deepEqual(
      await svg
        .locator('radialGradient stop')
        .evaluateAll((stops) => stops.map((s) => s.getAttribute('stop-color'))),
      pack.gem,
    )
    assert.equal(await card.locator('.au-charm path').first().getAttribute('d'), pack.charm)
    assert.equal(await style(selector, 'direction'), english ? 'rtl' : 'ltr')
    assert.equal(await style(selector, 'color-scheme'), mode)
    assert.equal(await style(selector, '--au-primary'), tokens.primary)
    assert.equal(await style(selector + ' > .au-card', 'border-top-style'), 'double')
    const border = (mode === 'dark' ? tokens.accent : tokens.line)
      .slice(1)
      .match(/../g)
      .map((hex) => parseInt(hex, 16))
      .join(', ')
    assert.equal(await style(selector + ' > .au-card', 'border-top-color'), 'rgb(' + border + ')')
    assert.equal(await style(selector + ' > .au-card button', 'border-top-left-radius'), '17px')
    assert.equal(await style(selector + ' .au-input', 'border-top-right-radius'), '14px')
    assert.equal(await style(selector + ' .au-switch', 'border-top-left-radius'), '7px')
    assert.equal(
      await style(selector + ' [role=option][aria-selected=true]', 'border-inline-start-width'),
      '4px',
    )
    await card.locator('img').evaluate((img) => img.decode())
    assert.ok(
      (await card.locator('img').getAttribute('src')).endsWith(mode === 'dark' ? 'night.svg' : 'day.svg'),
    )
  }
  await ticket('#system', 'light', false)
  await ticket('#fixed', 'dark', true)
  assert.ok(
    parseFloat(await style('#fixed button', 'min-height')) >
      parseFloat(await style('#system > .au-card button', 'min-height')),
  )
  assert.equal(await style('#inherited', '--au-radius'), '9px')
  assert.equal(await style('#inherited', '--au-primary'), pack.dark.primary)
  assert.equal(await style('#inherited button', 'border-top-left-radius'), '17px')
  assert.notEqual(await style('#nested button', 'border-top-left-radius'), '17px')
  assert.equal(await page.locator('#nested [d="' + pack.glyph + '"]').count(), 0)
  assert.equal(await page.locator('#system').getAttribute('data-au-nib'), pack.nib)
  assert.equal(await page.locator('#system').getAttribute('data-au-trail'), pack.trail.join(','))
  for (const [button, theme] of [
    [tab, id],
    [page.locator('#nested button'), 'tide'],
  ]) {
    await button.hover()
    await page.waitForFunction(
      (theme) => document.querySelector('canvas:popover-open')?.dataset.theme === theme,
      theme,
    )
  }
  await page.setViewportSize({ width: 320, height: 780 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.waitForSelector('#system[data-mode=dark]')
  await ticket('#system', 'dark', false)
  await ticket('#fixed', 'dark', true)
  assert.equal(await style('#nested', 'color-scheme'), 'light')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await tab.hover()
  await page.waitForSelector('canvas:popover-open')
  assert.equal(await page.locator('canvas[data-comet]').count(), 0)
  await page.emulateMedia({ colorScheme: 'light' })
  await page.waitForSelector('#system[data-mode=light]')
  assert.equal(await style('#fixed', '--au-primary'), pack.dark.primary)
  await page.goto(pathToFileURL(join(temp, 'index.html')).href + '?check#materials')
  await page.waitForSelector('[data-material]')
  const materials = await page.locator('[data-material]').evaluateAll((samples) =>
    samples.map((sample) => {
      const sender = getComputedStyle(sample.querySelector('.au-x-sender'))
      const heading = getComputedStyle(sample.querySelector('.au-x-dialogue > h3'))
      return {
        key: sample.dataset.material,
        radius: sender.borderRadius,
        outline: sender.outline,
        divider: heading.borderBottom,
      }
    }),
  )
  const matrix = new Map(materials.map(({ key, ...styles }) => [key, styles]))
  const names = [...new Set(materials.map(({ key }) => key.split('/')[2]))].filter(
    (name) => name !== 'standalone',
  )
  assert.ok(names.includes('amber') && names.includes('glowpost'))
  assert.equal(matrix.size, 2 * (names.length + 1) ** 2)
  for (const mode of ['light', 'dark']) {
    for (const inner of [id, ...names]) {
      const base = matrix.get([mode, inner, 'standalone'].join('/'))
      assert.ok(base)
      if (inner === id) assert.equal(base.radius, pack[mode].radius)
      assert.doesNotMatch(base.outline, /\bnone\b/)
      assert.doesNotMatch(base.divider, /\bnone\b/)
      for (const outer of names) {
        const key = [mode, inner, outer].join('/')
        assert.deepEqual(matrix.get(key), base, key + ' inherited outer material')
      }
    }
  }
  console.log('PASS standalone and nested theme materials:', matrix.size, 'contexts')
  assert.deepEqual(errors, [])
  console.log(
    'PASS local SVG, scoped CSS, system/explicit modes, multiple seals, nested themes, cursor, zh/en, RTL, focus, reduced motion, 320px',
  )
}

// Track the browser, renderer and esbuild processes without reading other sessions' command lines.
function children() {
  if (process.platform === 'win32') return []
  const ps = spawnSync('ps', ['-axo', 'pid=,ppid='], { encoding: 'utf8' })
  assert.equal(ps.status, 0)
  const pairs = ps.stdout
    .trim()
    .split('\n')
    .map((row) => row.trim().split(/\s+/).map(Number))
  const owned = new Set([process.pid])
  for (const parent of owned) {
    for (const [pid, ppid] of pairs) if (ppid === parent && pid !== ps.pid) owned.add(pid)
  }
  owned.delete(process.pid)
  return [...owned]
}

function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    if (error.code !== 'ESRCH') throw error
    return false
  }
}
let context
let owned = []
try {
  console.log(new Date().toISOString(), 'node', process.pid, temp)
  const pack = authorPack()
  await compile()
  context = await chromium.launchPersistentContext(profile, {
    headless: true,
    executablePath: shell,
    offline: true,
    colorScheme: 'light',
    viewport: { width: 960, height: 820 },
  })
  owned = children()
  console.log(new Date().toISOString(), 'Playwright pipe, child PIDs', owned, profile)
  await verify(context.pages()[0], pack)
} finally {
  await stop()
  await context?.close()
  if (context && process.platform !== 'win32') {
    for (let i = 0; i < 2; i++) {
      await pause(350)
      assert.deepEqual(owned.filter(alive), [])
    }
  }
  rmSync(temp, { recursive: true, force: true })
}
