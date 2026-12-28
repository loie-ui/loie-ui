// Offline, source-only visual contract. Run node tests/theme-app/materials-browser.mjs.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { build, stop } from 'esbuild'
import { chromium } from 'playwright'

const project = fileURLToPath(new URL('../../', import.meta.url))
const shell = process.env.AU_HEADLESS_SHELL
if (shell)
  assert.match(basename(await realpath(shell)), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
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
const app = `
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import {
  ThemeProvider, themes, Button, Card, Input, ElementSeal, Switch, Tag, Badge, Table,
} from './packages/ui/src'
import { decodeCharacterPack, encodeCharacterPack } from './packages/characters/src'
import { toCharacterTheme } from './packages/characters/src/theme'
import { choices, samplePack } from './site/wardrobe/presets'
import './packages/themes/src/style.css'
${styles.map((file) => `import './packages/ui/src/${file}.css'`).join('\n')}

const root = createRoot(document.querySelector('#root'))
window.events = []
const rows = ['A', 'B', 'C'].map(id => ({id}))
const columns = [{key:'id', dataIndex:'id', title:'Ticket', sorter:true}]
function Panel() {
  return <Card title="Queue" extra={<Badge count={4} />}>
    <div className="strip">
      <ElementSeal label="Seal" />
      <Tag color="primary">New</Tag>
      <Input aria-label="Draft" style={{width:180}} />
      <Button variant="primary" onClick={() => window.events.push('save')}>Save</Button>
      <Button variant="outline">Cancel</Button>
      <Switch onChange={checked => window.events.push('pin:' + checked)}>Pin</Switch>
    </div>
    <Table aria-label="Tickets" rowKey="id" columns={columns} dataSource={rows}
      pagination={{ pageSize:2 }} rowSelection={{onChange: keys => window.events.push('selected:' + keys.join(','))}} />
  </Card>
}
function Mini() {
  return <Card title="Nested"><Button variant="primary">Nested action</Button></Card>
}
// Strip the host-only radius field and expand short hex colours exactly as a
// palette-only author would. No theme ID or SVG is passed across the wire.
const colors = (tokens) => Object.fromEntries(Object.entries(tokens)
  .filter(([name]) => name !== 'radius')
  .map(([name, hex]) => [name,hex.length === 4 ? hex.replace(/[a-f0-9]/gi,'$&$&') : hex]))
const packs = new Map()
window.prepare = async (key, theme, motif, custom) => {
  const seed = decodeCharacterPack(await samplePack(choices.find(c => !c.pet)))
  const light = colors(themes[theme].light)
  const dark = colors(themes[theme].dark)
  if (custom) { light.primary = '#694089'; dark.primary = '#efd0ff' }
  seed.manifest.id = key
  seed.manifest.appearance = { light, dark, motif, radiusPx: parseInt(themes[theme].light.radius) }
  const bytes = encodeCharacterPack(seed)
  const decoded = decodeCharacterPack(bytes)
  const roundTrip = encodeCharacterPack(decoded)
  if (bytes.length !== roundTrip.length || bytes.some((v, i) => v !== roundTrip[i])) throw Error('Pack changed')
  packs.set(key, toCharacterTheme(decoded))
  return {id:'external--' + seed.manifest.publisher + '--' + key, light:light.primary,dark:dark.primary}
}
window.show = ({outer,theme,pack,mode,size,dir}) => {
  if (pack && !packs.has(pack)) throw Error('Unknown test pack')
  flushSync(() => root.render(
    <ThemeProvider id="host" theme={outer} mode={mode} size={size} dir={dir} locale="en-US">
      <ThemeProvider id="work" theme={theme} pack={packs.get(pack)}>
        <Panel />
        <ThemeProvider id="inherited"><Mini /></ThemeProvider>
        <ThemeProvider id="plain" theme="neutral"><Mini /></ThemeProvider>
      </ThemeProvider>
    </ThemeProvider>
  ))
}
`
const bundle = await build({
  stdin: { contents: app, resolveDir: project, loader: 'tsx' },
  absWorkingDir: project,
  alias: {
    '@loie-ui/characters': './packages/characters/src',
    '@loie-ui/themes': './packages/themes/src/index.ts',
  },
  jsx: 'automatic',
  bundle: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.png': 'dataurl', '.webp': 'dataurl' },
  outdir: 'in-memory',
  write: false,
}).finally(stop)
const source = (ext) => bundle.outputFiles.find((file) => file.path.endsWith(ext)).text

// Compare the browser's computed styles including pseudo-elements. A shared
// data attribute alone would also pass if both stylesheets stopped loading.
function inspect() {
  const get = (selector) => {
    const node = document.querySelector(selector)
    if (!node) throw Error('Missing ' + selector)
    return node
  }
  const style = (selector, pseudo) => {
    const s = getComputedStyle(get(selector), pseudo)
    return Object.fromEntries(
      [
        'display',
        'color',
        'backgroundColor',
        'backgroundImage',
        'backgroundPosition',
        'backgroundSize',
        'border',
        'borderBottom',
        'borderRadius',
        'boxShadow',
        'filter',
        'clipPath',
        'content',
        'height',
        'width',
        'padding',
        'fontSize',
        'fontFamily',
        'transform',
        'translate',
      ].map((k) => [k, s[k]]),
    )
  }
  const svg = (selector) => {
    const node = get(selector)
    // useId() is allowed to differ. Compare every drawing instruction and gradient.
    return node.outerHTML
      .replace(/id="[^"]+"/g, 'id="gradient"')
      .replace(/url\(#[^)]+\)/g, 'url(#gradient)')
  }
  const card = (scope) => {
    const base = scope + ' > .au-card'
    const charm = base + ' .au-charm'
    const corners = base + ' .au-corners'
    return {
      shape: style(base),
      trim: style(base, '::before'),
      title: style(base + ' h3', '::after'),
      ornament: get(base).dataset.ornament,
      corners: document.querySelector(corners)
        ? [style(corners), style(corners, '::before'), style(corners, '::after')]
        : null,
      charm: document.querySelector(charm)
        ? [style(charm), style(charm + ' svg'), svg(charm + ' svg')]
        : null,
      button: style(base + ' .au-primary'),
    }
  }
  const work = '#work > .au-card '
  const item = (selector, pseudo) => style(work + selector, pseudo)
  const host = get('#work')
  const input = get(work + 'input[aria-label=Draft]')
  const blocked = ['.au-primary', '.au-outline', '.au-input', '.au-switch', 'tbody input'].filter(
    (selector) => {
      const control = get(work + selector)
      const box = control.getBoundingClientRect()
      return [0.1, 0.5, 0.9].some((part) => {
        const top = document.elementFromPoint(box.left + box.width * part, box.top + box.height / 2)
        return !top || !control.contains(top)
      })
    },
  )
  return {
    blocked,
    identity: [host.dataset.theme, get('#inherited').dataset.theme, host.dataset.auMaterial ?? null],
    draft: [
      input === window.draft,
      document.activeElement === input,
      input.value,
      input.selectionStart,
      input.selectionEnd,
      input.selectionDirection,
    ],
    states: [get(work + '.au-switch').checked, get(work + 'tbody input').checked],
    events: window.events.slice(),
    neutral: card('#plain'),
    material: {
      main: card('#work'),
      inherited: card('#inherited'),
      seal: svg(work + 'svg[aria-label=Seal]'),
      mark: item('.au-d-count'),
      tag: item('.au-tag'),
      outline: item('.au-outline'),
      left: item('.au-primary', '::before'),
      right: item('.au-primary', '::after'),
      field: item('input[aria-label=Draft]'),
      track: item('.au-switch'),
      knob: item('.au-switch', '::before'),
      table: item('.au-table'),
      header: item('th'),
      first: item('tbody td'),
      pager: item('.au-table-pager [aria-current]'),
    },
  }
}
const profile = await mkdtemp(join(tmpdir(), 'au-materials-'))
const owned = () =>
  process.platform === 'win32'
    ? []
    : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((l) => l.includes('--user-data-dir=' + profile))
        .map((l) => Number(l.trim().split(/\s+/)[0]))
let context
try {
  context = await chromium.launchPersistentContext(profile, {
    headless: true,
    executablePath: shell,
    offline: true,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    viewport: { width: 1200, height: 960 },
  })
  console.log(
    new Date().toISOString(),
    process.pid,
    profile,
    owned(),
    context.browser().version(),
    'offline pipe',
  )
  const page = context.pages()[0]
  const errors = []
  page.setDefaultTimeout(3500)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (r) => {
    if (!r.url().startsWith('data:')) errors.push('Unexpected request: ' + r.url().slice(0, 80))
  })
  await page.setContent(
    '<!doctype html><style>body{margin:0}#host{width:860px;padding:12px}.strip{display:flex;align-items:center;gap:12px;margin-bottom:15px}' +
      source('.css') +
      '</style><div id="root"></div>',
  )
  await page.addScriptTag({ content: source('.js') })
  const display = async (props) => {
    await page.evaluate((args) => window.show(args), props)
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    )
    const sample = await page.evaluate(inspect)
    assert.deepEqual(sample.blocked, [], JSON.stringify(props) + ' controls remain reachable')
    return sample
  }
  const neutral = await display({})
  assert.deepEqual(neutral.identity, ['neutral', 'neutral', null])
  assert.equal(neutral.material.main.ornament, 'false')
  assert.equal(neutral.material.main.corners, null)
  assert.equal(neutral.material.main.charm, null)
  assert.equal(neutral.material.main.button.backgroundImage, 'none')
  assert.equal(neutral.material.main.button.boxShadow, 'none')
  const clover = await display({ theme: 'clover' })
  assert.deepEqual(clover.identity, ['clover', 'clover', null])
  assert.ok(clover.material.main.charm && clover.material.main.corners)
  assert.notEqual(
    clover.material.main.button.backgroundImage,
    neutral.material.main.button.backgroundImage,
  )
  assert.notEqual(
    clover.material.main.button.backgroundColor,
    neutral.material.main.button.backgroundColor,
  )
  assert.deepEqual(clover.neutral, neutral.neutral, 'a neutral island stays quiet inside clover')
  console.log('PASS neutral by default and explicit clover decorations')

  const draft = page.getByLabel('Draft')
  const save = page.getByRole('button', { name: 'Save', exact: true })
  const pin = page.getByRole('switch', { name: 'Pin' })
  const row = page.getByLabel('Select row A', { exact: true })
  const edited = 'Draft · 仅内部可见'
  await draft.fill(edited)
  await pin.click()
  await row.check()
  await draft.focus()
  await draft.evaluate((el) => {
    window.draft = el
    el.setSelectionRange(1, 6, 'backward')
  })
  const events = ['pin:true', 'selected:A']
  const state = (sample) => {
    assert.deepEqual(sample.draft, [true, true, edited, 1, 6, 'backward'])
    assert.deepEqual(sample.states, [true, true])
    assert.deepEqual(sample.events, events)
  }
  const picture = () =>
    page.locator('#work > .au-card').screenshot({ animations: 'disabled', caret: 'hide' })
  const sizes = ['small', 'medium', 'large']
  let pairs = 0
  for (const [theme, motif] of [
    ['tide', 'wave'],
    ['glowpost', 'wing'],
  ]) {
    const pack = 'material-' + motif
    const base = await page.evaluate((args) => window.prepare(...args), [pack, theme, motif, false])
    const custom = await page.evaluate(
      (args) => window.prepare(...args),
      [pack + '-custom', theme, motif, true],
    )
    assert.notEqual(custom.id, base.id)
    for (const dir of ['ltr', 'rtl'])
      for (const mode of ['light', 'dark']) {
        const heights = []
        for (const size of sizes) {
          const props = { mode, size, dir }
          const label = [theme, mode, size, dir].join(' ')
          const builtin = await display({ ...props, theme })
          state(builtin)
          assert.deepEqual(builtin.identity, [theme, theme, motif])
          assert.equal(builtin.material.main.charm[1].width, theme === 'tide' ? '46px' : '48px')
          assert.equal(
            builtin.material.main.button.borderRadius.startsWith(theme === 'tide' ? '9px' : '5px'),
            true,
          )
          assert.match(builtin.material.knob.backgroundImage, /radial-gradient/)
          if (theme === 'glowpost')
            assert.match(builtin.material.first.backgroundImage, /repeating-linear-gradient/)
          else assert.match(builtin.material.main.corners[1].backgroundImage, /^url\(/)
          heights.push(parseFloat(builtin.material.main.button.height))
          const before = await picture()
          // A different enclosing theme and fallback must not leak into the pack.
          const imported = await display({ ...props, outer: 'clover', theme: 'amber', pack })
          state(imported)
          assert.deepEqual(imported.identity, [base.id, base.id, motif])
          assert.deepEqual(imported.neutral, builtin.neutral, label + ' nested neutral')
          assert.deepEqual(
            imported.material,
            builtin.material,
            label + ' CSS, pseudo-elements and emblems',
          )
          assert.ok(before.equals(await picture()), label + ' card renders the same pixels')
          pairs++
          const changed = await display({
            ...props,
            outer: 'clover',
            theme: 'amber',
            pack: pack + '-custom',
          })
          state(changed)
          assert.deepEqual(changed.identity, [custom.id, custom.id, motif])
          const expected = custom[mode].match(/[0-9a-f]{2}/g).map((v) => parseInt(v, 16))
          assert.equal(changed.material.main.button.backgroundColor, 'rgb(' + expected.join(', ') + ')')
          assert.notEqual(
            changed.material.main.button.backgroundColor,
            builtin.material.main.button.backgroundColor,
          )
          assert.equal(
            changed.material.main.button.borderRadius,
            builtin.material.main.button.borderRadius,
          )
          assert.equal(changed.material.seal, builtin.material.seal)
          assert.deepEqual(
            changed.neutral,
            builtin.neutral,
            label + ' custom colours stay inside their scope',
          )
          // Removing a fallback must retain the external identity and geometry.
          const restored = await display({ ...props, pack })
          state(restored)
          assert.deepEqual(restored.identity, [base.id, base.id, motif])
          assert.deepEqual(restored.material, builtin.material, label + ' restored from another palette')
        }
        assert.ok(heights[0] < heights[1] && heights[1] < heights[2], theme + ' size steps')
      }
    await page.keyboard.press('Tab')
    assert.ok(await save.evaluate((node) => node === document.activeElement))
    await page.keyboard.press('Enter')
    await save.click()
    await pin.press('Space')
    await row.press('Space')
    assert.equal(await pin.isChecked(), false)
    assert.equal(await row.isChecked(), false)
    await pin.click()
    await row.check()
    events.push('save', 'save', 'pin:false', 'selected:', 'pin:true', 'selected:A')
    await page.mouse.move(1, 1)
    await draft.focus()
    await draft.evaluate((el) => el.setSelectionRange(1, 6, 'backward'))
    const reset = await display({})
    state(reset)
    assert.deepEqual(reset.identity, neutral.identity)
    assert.deepEqual(reset.material.main, neutral.material.main)
    assert.deepEqual(reset.neutral, neutral.neutral)
  }
  assert.equal(pairs, 24)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    pairs,
    'material pairs, two custom palettes, nested scopes, selection, draft, focus and events',
  )
} finally {
  await context?.close()
  for (const wait of [250, 500]) {
    await pause(wait)
    assert.deepEqual(owned(), [])
  }
  await rm(profile, { force: true, recursive: true })
}
