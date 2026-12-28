// Run node tests/feedback/layers-browser.mjs. Builds the source modules in
// memory and opens them in an isolated Headless Shell. No server, no assets.
// Everything here depends on real layout, the top layer or forced colours, so
// jsdom cannot see it.
import assert from 'node:assert/strict'
import { realpath } from 'node:fs/promises'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, stop } from 'esbuild'
import { chromium } from 'playwright'

const shell = process.env.AU_HEADLESS_SHELL
if (shell)
  assert.match(basename(await realpath(shell)), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
const project = fileURLToPath(new URL('../../', import.meta.url))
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
import { StrictMode, useState } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server.browser'
import {
  Alert, Anchor, AppShell, Card, CommandPalette, DeskCompanion, Dropdown, Field, Grid, Image, Input,
  Link, Menu, Modal, Form, OtpInput,
  MultiSelect, Notification, Rate, SearchInput, Select, ShowChoices, Steps, Switch, Table, Tabs, Tag,
  TagsInput, TextArea, ThemeProvider, Toast, ToolApproval, useNotification,
} from './packages/ui/src'
import { palette } from './packages/characters/src/colors'
import { catalog } from './site/generated/catalog'
import './packages/themes/src/style.css'
${styles.map((file) => `import './packages/ui/src/${file}.css'`).join('\n')}

window.calls = []
const actions = [
  { value: 'view', label: 'View' },
  { value: 'price', label: 'Price' },
  { value: 'remove', label: 'Remove' },
]
const items = ['a', 'b', 'c'].map((value) => ({ value, label: 'Item ' + value, children: value }))
const rows = Array.from({ length: 12 }, (_, i) => ({ id: 'r' + (i + 1), name: 'Row ' + (i + 1) }))

function RowMenus() {
  return (
    <div style={{ width: 420, paddingBottom: 900 }}>
      <Table
        aria-label="Goods"
        height={330}
        dataSource={rows}
        rowKey="id"
        columns={[
          { key: 'name', title: 'Name', dataIndex: 'name' },
          {
            key: 'more',
            title: 'More',
            render: (_, row) => (
              <Dropdown trigger={'More ' + row.id} items={actions} onChange={(v) => window.calls.push(row.id + ':' + v)} />
            ),
          },
        ]}
      />
    </div>
  )
}
function Notices() {
  const [open, setOpen] = useState(false)
  const [notes, setNotes] = useState([])
  window.modal = setOpen
  window.raise = (text, duration = 0) => setNotes((n) => [...n, { text, duration }])
  const drop = (text) => setNotes((n) => n.filter((x) => x.text !== text))
  return (
    <>
      <button onClick={() => window.calls.push('page')}>Page action</button>
      <Modal title="Edit" open={open} onOpenChange={setOpen}>
        <Field label="Price"><Input defaultValue="158" /></Field>
        <Dropdown trigger="Unit" items={actions} onChange={(v) => window.calls.push('unit:' + v)} />
      </Modal>
      {notes.map(({ text, duration }) =>
        text.startsWith('note') ? (
          <Notification key={text} message={text} duration={duration} onClose={() => drop(text)} />
        ) : (
          <Toast key={text} type="error" message={text} duration={duration} onClose={() => drop(text)} />
        ),
      )}
    </>
  )
}
function NoticeCommands() {
  const api = useNotification({ maxCount: 2 })
  const [depth, setDepth] = useState(0)
  window.notify = api
  window.depth = setDepth
  return <>
    <ThemeProvider theme="tide" locale="en-US" mode="dark">{api.holder}</ThemeProvider>
    <Modal title="Outer" open={depth > 0}>
      <Modal title="Inner" open={depth > 1} onOpenChange={() => setDepth(1)}>
        <Input aria-label="Draft" defaultValue="158" />
      </Modal>
    </Modal>
  </>
}
// The surface goes away in the same update that raises the notice.
function Handoff({ kind, keep }) {
  const [done, setDone] = useState(false)
  const [photo, setPhoto] = useState({ src: 'https://local.test/ok.png', preview: true })
  const finish = () => setDone(true)
  window.finish = finish
  window.photo = (next) => setPhoto((old) => ({ ...old, ...next }))
  const dialog = <Modal title="Edit" open={!done} onOk={finish}>Body</Modal>
  return (
    <>
      <p id="page">Page</p>
      {kind === 'palette' && <CommandPalette items={[{ label: 'Create', value: 'new' }]} onChange={finish} />}
      {kind === 'modal' && !done && dialog}
      {kind === 'kept modal' && dialog}
      {kind === 'nested' && <Modal title="Outer" open>Outer body{!done && dialog}</Modal>}
      {kind === 'image' && <Image alt="photo" {...photo} />}
      {keep ? (
        <Toast message="Done" duration={0} open={done} onOpenChange={setDone} />
      ) : (
        done && <Toast message="Done" duration={0} onClose={() => setDone(false)} />
      )}
    </>
  )
}
// How a controlled parent records an answer, from prompt to careless.
function Answers({ kind }) {
  const [answer, setAnswer] = useState([])
  const [off, setOff] = useState(false)
  return (
    <ShowChoices
      question="Restock?"
      options={[{ value: 'today', label: 'Today' }, { value: 'tomorrow', label: 'Tomorrow' }]}
      value={answer}
      submitted={answer.length > 0}
      disabled={off}
      onSubmit={(values) => {
        window.calls.push(values[0])
        const record = () => setAnswer(values)
        if (kind === 'at once') return record()
        if (kind === 'late') return void setTimeout(record, 600)
        if (kind === 'awaited') return new Promise((done) => setTimeout(() => done(record()), 600))
        if (kind === 'resolved first') return setTimeout(record, 600), Promise.resolve()
        setOff(true)
        setTimeout(() => setOff(false), 100)
        setTimeout(record, 600)
      }}
    />
  )
}
// Rendered to HTML first and hydrated later, like a page from a server.
const pages = {
  cards: () => (
    <ThemeProvider>
      <Grid columns={{ xs: 1, md: 2, lg: 3 }}>
        <Card title="One">1</Card><Card title="Two">2</Card><Card title="Three">3</Card>
      </Grid>
      <p id="after">After</p>
    </ThemeProvider>
  ),
  shell: ({ width }) => (
    <ThemeProvider locale="en-US">
      <div style={{ width }}>
        <AppShell header={<strong>Workspace</strong>} nav={<Link href="#today">Today</Link>}>
          <Input id="draft" aria-label="Draft" />
        </AppShell>
      </div>
    </ThemeProvider>
  ),
}
const Fields = () => (
  <div style={{ display: 'grid', gap: 24, padding: 24, width: 420 }}>
    <Input aria-label="input" />
    <TextArea aria-label="textarea" />
    <SearchInput aria-label="search" />
    <TagsInput aria-label="tags" defaultValue={['one']} />
    <Select aria-label="select" options={actions} showSearch />
    <MultiSelect aria-label="multi" options={actions} showSearch />
  </div>
)
// Every documented component, plus the states their examples do not start in.
const documented = catalog.filter(({ name }) => !['FluidCursor', 'BackTop', 'DeskCompanion'].includes(name))
const Gallery = () => (
  <div style={{ display: 'grid', gap: 14, padding: 20, width: 860 }}>
    <div>
      <Tag>plain</Tag><Tag color="primary">brand</Tag><Tag color="success">good</Tag><Tag color="danger">bad</Tag>
    </div>
    {['line', 'card', 'pill'].map((v) => <Tabs key={v} variant={v} items={items} />)}
    <Menu items={items} value="b" />
    <Anchor items={[{ id: 'edge', label: 'Anchor' }]} />
    <Steps items={items} defaultValue="b" />
    <Dropdown defaultOpen defaultValue="view" items={actions} />
    <ShowChoices question="Answered" options={actions} defaultValue={['view']} defaultSubmitted />
    <ShowChoices question="Pending" multiple defaultValue={['keep']}
      options={[{value: 'keep', label: 'Keep', description: 'Selected note'}]} />
    <ToolApproval id="1" title="Approved" result={{ id: '1', decision: 'approved', reason: 'fine' }} />
    <ToolApproval id="2" title="Rejected" result={{ id: '2', decision: 'rejected', reason: 'not now' }} />
    {['info', 'success', 'warning', 'error'].map((v) => <Alert key={v} type={v} message={v} description="more" />)}
    <Table
      rowKey="id"
      dataSource={rows.slice(0, 3)}
      columns={[{ key: 'name', title: 'Name', dataIndex: 'name', sorter: true }]}
      sort={{ key: 'name', order: 'ascend' }}
      activeRowKey="r1"
      rowSelection={{ selectedRowKeys: ['r2'] }}
    />
    <MultiSelect aria-label="picked" options={actions} defaultValue={['view', 'price']} />
    <Rate defaultValue={2} />
    <Switch id="off">off</Switch>
    <Switch id="on" defaultChecked>on</Switch>
    <Input id="edge" aria-label="edge" />
    {documented.map(({ name, demo: Demo }) => <section key={name} data-demo={name}><Demo /></section>)}
  </div>
)
window.allowed = (tokens, mode) => {
  try {
    return !!palette(tokens, mode)
  } catch {
    return false
  }
}
const scenes = {
  reset: () => (
    <Form onReset={e=>{e.preventDefault(); window.calls.push('cancel')}}>
      <OtpInput name="code" defaultValue="123456" aria-label="Code" />
      <Select name="choice" aria-label="Choice" options={actions} />
      <ShowChoices question="Choose" options={actions} submitted={false} allowReselect={false}
        onSubmit={v=>{window.calls.push(v[0]); return new Promise(()=>{})}} />
      <button type="reset">Reset</button>
    </Form>
  ),
  rows: RowMenus,
  notices: Notices,
  commands: NoticeCommands,
  handoff: Handoff,
  answers: Answers,
  fields: Fields,
  gallery: Gallery,
  pet: () => (
    <>
      <DeskCompanion />
      <button id="last" style={{ display: 'block', width: '100%' }}>Last action</button>
    </>
  ),
}
let root
window.show = (name, props, scene) => {
  root?.unmount()
  window.calls.length = 0
  const host = document.getElementById('root')
  host.replaceChildren()
  root = createRoot(host)
  const Scene = scenes[name]
  // Strict effects run twice, which also exercises every cleanup.
  root.render(<StrictMode><ThemeProvider locale="en-US" {...props}><Scene {...scene} /></ThemeProvider></StrictMode>)
}
// Two applications on one page, each with its own root and theme.
window.neighbours = () => {
  root?.unmount()
  const hosts = ['first', 'second'].map((id) => Object.assign(document.createElement('div'), { id }))
  document.getElementById('root').replaceChildren(...hosts)
  const [first, second] = hosts.map((host) => createRoot(host))
  first.render(<ThemeProvider theme="amber" locale="en-US"><Modal title="Price" open>158</Modal></ThemeProvider>)
  second.render(<ThemeProvider theme="tide" mode="dark" locale="en-US"><Toast message="Offline" duration={0} /></ThemeProvider>)
  window.leave = () => first.unmount()
}
// One copy of React renders both a workspace and a same-origin embedded preview.
window.preview = () => {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'display:block;border:0;width:360px;height:460px'
  document.body.append(frame)
  const doc = frame.contentDocument
  doc.head.append(document.querySelector('style').cloneNode(true))
  const preview = createRoot(doc.body.appendChild(doc.createElement('div')))
  window.previewOpen = (open) => preview.render(
    <StrictMode>
      <ThemeProvider theme="tide" locale="en-US">
        <Modal title="Preview" open={open}>Editor</Modal>
        <Toast message="Preview saved" duration={0} />
      </ThemeProvider>
    </StrictMode>,
  )
  window.previewOpen(false)
  window.leavePreview = () => { preview.unmount(); frame.remove() }
}
window.serve = (name, props) => {
  root?.unmount()
  const Page = pages[name]
  document.getElementById('root').innerHTML = renderToString(<Page {...props} />)
}
window.hydrate = (name, props) => {
  const Page = pages[name]
  root = hydrateRoot(document.getElementById('root'), <Page {...props} />)
}
`
const bundle = await build({
  stdin: { contents: app, resolveDir: project, loader: 'tsx' },
  absWorkingDir: project,
  alias: {
    '@loie-ui/themes': './packages/themes/src/index.ts',
    '@loie-ui/react': './packages/ui/src/index.ts',
    '@loie-ui/markdown': './packages/markdown/src/index.ts',
  },
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"development"' },
  loader: { '.webp': 'dataurl' },
  bundle: true,
  write: false,
  outdir: 'in-memory',
}).finally(stop)
const source = (ext) => bundle.outputFiles.find((file) => file.path.endsWith(ext)).text

// A control counts as reachable only when its centre and both ends are on top.
const reachable = (node) => {
  const box = node.getBoundingClientRect()
  return [0.1, 0.5, 0.9].every((share) => {
    const top = document.elementFromPoint(box.left + box.width * share, box.top + box.height / 2)
    return !!top && node.contains(top)
  })
}
const box = (locator) => locator.evaluate((node) => node.getBoundingClientRect().toJSON())
const apart = (a, b) => a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left

// Runs in the page. Lists text below 4.5:1 (3:1 when large) as well as icons and
// control edges below 3:1, measured on the colours that are really painted.
function weakSpots() {
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const known = new Map()
  const paint = (color) => {
    if (!known.has(color)) {
      pen.clearRect(0, 0, 1, 1)
      pen.fillStyle = color
      pen.fillRect(0, 0, 1, 1)
      known.set(color, [...pen.getImageData(0, 0, 1, 1).data])
    }
    return known.get(color)
  }
  const over = (color, under) => {
    const [r, g, b, a] = paint(color)
    return [r, g, b].map((v, i) => (v * a) / 255 + under[i] * (1 - a / 255))
  }
  const light = (rgb) => {
    const [r, g, b] = rgb.map((v) =>
      v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
    )
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const ratio = (a, b) => {
    const [x, y] = [light(a), light(b)]
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
  }
  const css = (node, part) => getComputedStyle(node, part)
  const backdrop = (node) => {
    const layers = []
    for (let n = node; n; n = n.parentElement) layers.unshift(css(n).backgroundColor)
    return layers.reduce((under, color) => over(color, under), [255, 255, 255])
  }
  const weak = []
  const check = (name, color, under, least) => {
    const value = ratio(over(color, under), under)
    if (value < least) weak.push(name + ' ' + value.toFixed(3))
  }
  const where = (node) =>
    (node.closest('[data-demo]')?.dataset.demo ?? 'state') + ' .' + (node.className || node.tagName)
  for (const node of document.querySelectorAll('#root *')) {
    if (![...node.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue
    if (!node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    if (node.closest(':disabled, [aria-disabled=true], [data-disabled=true], svg')) continue
    // The arrow of a sorted column is an icon. It is checked below.
    if (node.matches('.au-table-order > [aria-hidden], .au-table-order > span:last-child')) continue
    const { color, fontSize, fontWeight } = css(node)
    const size = parseFloat(fontSize)
    const large = size >= 24 || (size >= 18.66 && fontWeight >= 700)
    const text = '"' + node.textContent.trim().slice(0, 16) + '" ' + where(node)
    check(text, color, backdrop(node), large ? 3 : 4.5)
  }
  const pick = (selector) => document.querySelector(selector)
  for (const node of document.querySelectorAll('.au-notice-mark, .au-rate, .au-x-stars'))
    check(where(node), css(node).color, backdrop(node), 3)
  const arrow = pick('[aria-sort=ascending] .au-table-order span:last-child')
  check('sort arrow', css(arrow).color, backdrop(arrow), 3)
  const root = pick('.au-root')
  for (const under of [backdrop(root), paint(css(root).getPropertyValue('--au-surface')).slice(0, 3)])
    for (const selector of ['#off', '#on', '.au-pick-tags', '#edge'])
      check(selector + ' edge', css(pick(selector)).borderTopColor, under, 3)
  // A theme may draw the knob as a gradient. Its ring or some part of it has to
  // stand out from the track.
  const knob = css(pick('#on'), '::before'),
    track = paint(css(pick('#on')).backgroundColor).slice(0, 3)
  const drawn = knob.backgroundImage.match(/(?:rgba?|color)\([^)]*\)/g) ?? []
  const best = Math.max(
    ...[knob.backgroundColor, knob.outlineColor, ...drawn].map((color) =>
      ratio(over(color, track), track),
    ),
  )
  if (best < 3) weak.push('knob ' + best.toFixed(3))
  return weak
}

const browser = await chromium.launch({ headless: true, executablePath: shell })
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)
async function open(options, scene, props, own) {
  const context = await browser.newContext({ offline: true, serviceWorkers: 'block', ...options })
  await context.route('https://local.test/*', (route) =>
    route.request().url().endsWith('/ok.png')
      ? route.fulfill({ contentType: 'image/png', body: pixel })
      : route.fulfill({ contentType: 'text/plain', body: 'not an image' }),
  )
  const page = await context.newPage()
  const failures = []
  page.setDefaultTimeout(4000)
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (msg) => msg.type() === 'error' && failures.push(msg.text()))
  // Without this meta tag an emulated phone lays the page out 980px wide.
  await page.setContent(
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<style>body{margin:0}' +
      source('.css') +
      '</style><div id="root"></div>',
  )
  await page.addScriptTag({ content: source('.js') })
  if (scene) await page.evaluate((args) => window.show(...args), [scene, props, own])
  return {
    page,
    async done() {
      assert.deepEqual(failures, [])
      await context.close()
    },
  }
}
const desktop = { viewport: { width: 1280, height: 800 } }
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }

const checks = {
  async reset() {
    const { page, done } = await open(desktop, 'reset')
    const code = page.getByLabel('Code', { exact: true })
    await code.fill('654321')
    const choice = page.getByLabel('Choice', { exact: true })
    await choice.click()
    await page.locator('.au-pick-popup').getByText('Price').click()
    const answer = page.getByRole('button', { name: 'View' })
    await answer.click()
    assert.ok(await answer.isDisabled())
    // A real button activation can run microtasks between native listeners.
    // Calling form.reset() from a script never exercises this ordering.
    await page.getByRole('button', { name: 'Reset' }).click()
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
    assert.deepEqual(await page.evaluate(() => window.calls), ['view', 'cancel'])
    assert.equal(await code.inputValue(), '654321')
    assert.equal(await choice.inputValue(), 'price')
    assert.ok(await answer.isDisabled())
    await done()
    return 'cancelled native reset preserves the draft and the in-flight answer'
  },
  async menus() {
    for (const dir of ['ltr', 'rtl']) {
      const { page, done } = await open(desktop, 'rows', { dir })
      const trigger = page.getByRole('button', { name: 'More r7' })
      await trigger.click()
      const menu = page.getByRole('menu')
      const reach = await page
        .getByRole('menuitemradio')
        .evaluateAll(
          (nodes, test) => nodes.map((node) => new Function('node', 'return (' + test + ')(node)')(node)),
          reachable.toString(),
        )
      assert.deepEqual(reach, [true, true, true], dir + ' menu in a table cell')
      const [m, t] = [await box(menu), await box(trigger)]
      const edge = dir === 'rtl' ? 'right' : 'left'
      assert.ok(Math.abs(m[edge] - t[edge]) < 1.5, dir + ' menu lines up with its trigger')
      await page.getByRole('menuitemradio', { name: 'Remove' }).click()
      assert.deepEqual(await page.evaluate(() => window.calls), ['r7:remove'])
      assert.ok(await trigger.evaluate((node) => node === document.activeElement))
      // The menu may not stay behind when its row scrolls out of the table.
      const first = page.getByRole('button', { name: 'More r1', exact: true })
      await first.click()
      await menu.waitFor()
      await page.locator('.au-table-scroll').evaluate((node) => node.scrollTo(0, 9999))
      await menu.waitFor({ state: 'detached' })
      assert.ok(await first.evaluate((node) => node === document.activeElement))
      await done()
    }
    return 'row menus are complete, aligned in both directions and leave with their row'
  },
  async notices() {
    {
      const { page, done } = await open(desktop, 'notices')
      const note = (text) => page.locator('.au-toast, .au-notification').filter({ hasText: text })
      const close = (text) => note(text).getByRole('button', { name: 'Close' })
      await page.evaluate(() => window.raise('early'))
      await close('early').waitFor()
      await page.evaluate(() => window.modal(true))
      await page.locator('dialog[open]').waitFor()
      await page.evaluate(() => window.raise('late'))
      await close('late').waitFor()
      await page.waitForTimeout(300)
      for (const text of ['early', 'late'])
        assert.ok(await close(text).evaluate(reachable), text + ' can be dismissed over a modal')
      assert.ok(apart(await box(note('early')), await box(note('late'))), 'notices do not overlap')
      await close('early').click()
      await note('early').waitFor({ state: 'detached' })
      await page.waitForTimeout(300)
      assert.ok(await close('late').evaluate(reachable), 'the other notice still works')
      assert.equal(await page.getByRole('textbox').inputValue(), '158')
      // A menu inside the modal is above it, and Escape closes one layer at a time.
      await page.getByRole('button', { name: 'Unit' }).click()
      assert.ok(await page.getByRole('menuitemradio', { name: 'Remove' }).evaluate(reachable))
      await page.keyboard.press('Escape')
      assert.equal(await page.getByRole('menu').count(), 0)
      assert.equal(await page.locator('dialog[open]').count(), 1)
      await page.keyboard.press('Escape')
      await page.waitForTimeout(300)
      assert.equal(await page.locator('dialog[open]').count(), 0)
      assert.ok(await close('late').evaluate(reachable), 'the notice returns to the page')
      await page.getByRole('button', { name: 'Page action' }).click()
      await close('late').click()
      assert.equal(await page.locator('.au-toast').count(), 0)
      // Different edges share a row while there is room.
      await page.evaluate(() => (window.raise('one'), window.raise('note'), window.raise('two')))
      await close('two').waitFor()
      await page.waitForTimeout(300)
      assert.equal((await box(note('one'))).top, (await box(note('note'))).top)
      await page.setViewportSize({ width: 390, height: 844 })
      await page.waitForTimeout(300)
      const boxes = await Promise.all(['one', 'note', 'two'].map((text) => box(note(text))))
      for (const [i, a] of boxes.entries())
        for (const b of boxes.slice(i + 1)) assert.ok(apart(a, b), 'narrow screens stack every notice')
      await done()
    }
    return 'notices stack, rise above a modal and return, one close at a time'
  },
  async handoff() {
    const kinds = ['palette', 'modal', 'kept modal', 'nested', 'image']
    const changes = [{ preview: false }, { src: '' }, { src: 'https://local.test/broken.png' }, null]
    for (const kind of kinds)
      for (const keep of [false, true])
        for (const change of kind === 'image' ? changes : [undefined]) {
          const name = [kind, keep ? 'mounted notice' : 'new notice', JSON.stringify(change)].join(', ')
          const { page, done } = await open(desktop, 'handoff', {}, { kind, keep })
          const note = page.locator('.au-toast')
          const close = note.getByRole('button', { name: 'Close' })
          const finish = async () => {
            if (kind === 'palette') {
              await page.getByRole('button', { name: 'Command palette' }).click()
              await page.keyboard.press('Enter')
            } else if (kind === 'image') {
              await page.getByRole('button', { name: 'Enlarge photo' }).click()
              await page.locator('dialog[open]').waitFor()
              if (change) await page.evaluate((next) => window.photo(next), change)
              else await page.keyboard.press('Escape')
              await page.locator('dialog[open]').waitFor({ state: 'detached' })
              await page.evaluate(() => window.finish())
            } else {
              const dialog = page.getByRole('dialog', { name: 'Edit', exact: true })
              await dialog.getByRole('button', { name: 'OK' }).click()
            }
          }
          const settled = async () => {
            await page.waitForTimeout(250)
            assert.equal(await page.locator('#page').count(), 1, name + ': the page is still there')
            assert.equal(await note.count(), 1, name + ': the notice shows once')
            assert.ok(await close.evaluate(reachable), name + ': the notice can be dismissed')
            assert.equal(
              await note.evaluate((node) => node.closest('dialog')?.querySelector('h2')?.textContent),
              kind === 'nested' ? 'Outer' : undefined,
              name + ': the notice sits on the surface that is left',
            )
          }
          await finish()
          await settled()
          if (kind === 'palette') {
            assert.ok(
              await page
                .getByRole('button', { name: 'Command palette' })
                .evaluate((node) => node === document.activeElement),
              name + ': focus returns to the entry',
            )
          }
          await close.click()
          assert.equal(await note.count(), 0)
          // Dismissing opens the dialogs again on a new node.
          if (kind !== 'image') {
            await finish()
            await settled()
          }
          await done()
        }
    // A modal blocks the whole document, also for a neighbouring application.
    // Its message stays usable, keeps its theme and outlives the other one.
    const { page, done } = await open(desktop)
    await page.evaluate(() => window.neighbours())
    const note = page.locator('.au-toast').filter({ hasText: 'Offline' })
    const close = note.getByRole('button', { name: 'Close' })
    const theme = () => note.evaluate((node) => ({ ...node.closest('.au-root').dataset }))
    await page.waitForTimeout(300)
    assert.ok(await close.evaluate(reachable), 'a neighbour can still be read and dismissed')
    assert.equal((await theme()).theme + ' ' + (await theme()).mode, 'tide dark')
    await page.evaluate(() => window.leave())
    await page.waitForTimeout(300)
    assert.equal(await note.count(), 1)
    assert.ok(await note.evaluate((node) => document.getElementById('second').contains(node)))
    await close.click()
    assert.equal(await note.count(), 0)
    await done()
    return 'a surface may vanish while a notice appears, and the page and the message both survive'
  },
  async room() {
    const long = ' Please check the item again before you continue.'.repeat(11)
    for (const [options, texts, zoom] of [
      [phone, ['one' + long, 'note a' + long, 'note b' + long, 'note c' + long], 1],
      [{ ...phone, viewport: { width: 667, height: 375 } }, ['1', '2', '3', '4', '5', '6'], 1],
      [desktop, ['one' + long, 'two' + long, 'note a' + long, 'note b' + long, 'note c' + long], 2],
      [{ ...phone, viewport: { width: 667, height: 375 } }, ['long' + long.repeat(9), 'next'], 1],
    ]) {
      const { page, done } = await open(options, 'notices')
      if (zoom > 1) await page.addStyleTag({ content: '.au-notice { font-size: ' + 14 * zoom + 'px }' })
      await page.evaluate(() => window.modal(true))
      await page.evaluate((all) => all.forEach((text) => window.raise(text)), texts)
      const shown = page.locator(':is(.au-toast, .au-notification):not([data-waiting])')
      const seen = new Set()
      await page.waitForTimeout(300)
      assert.ok((await shown.count()) < texts.length, 'the sample is too tall for the screen')
      for (let left = texts.length; left; left--) {
        await page.waitForTimeout(300)
        const count = await shown.count()
        assert.ok(count > 0, 'something is showing while ' + left + ' are left')
        const boxes = []
        for (let i = 0; i < count; i++) {
          const text = (await shown.nth(i).innerText()).trim()
          seen.add(text)
          boxes.push(await box(shown.nth(i)))
          assert.ok(
            await shown.nth(i).getByRole('button', { name: 'Close' }).evaluate(reachable),
            'close is reachable for "' + text.slice(0, 12) + '" with ' + left + ' left',
          )
        }
        for (const [i, a] of boxes.entries())
          for (const b of boxes.slice(i + 1)) assert.ok(apart(a, b), 'visible notices do not overlap')
        await shown.first().getByRole('button', { name: 'Close' }).click()
      }
      assert.equal(seen.size, texts.length, 'every notice had its turn')
      await done()
    }
    // A notice that has to wait has not been read, so its time has not started.
    const { page, done } = await open({ viewport: { width: 667, height: 200 } }, 'notices')
    await page.evaluate(
      () => (window.raise('stays'), window.raise('also stays'), window.raise('timed', 500)),
    )
    const timed = page.locator('.au-toast').filter({ hasText: 'timed' })
    await page.waitForTimeout(900)
    assert.equal(await timed.count(), 1, 'a waiting notice does not expire unseen')
    assert.equal(await timed.isVisible(), false)
    await page.locator('.au-toast').first().getByRole('button', { name: 'Close' }).click()
    await page.waitForTimeout(250)
    assert.ok(await timed.isVisible())
    await timed.waitFor({ state: 'detached' })
    await done()
    return 'notices that do not fit wait for their turn, and every close button stays on screen'
  },
  async commands() {
    const { page, done } = await open(phone, 'commands')
    await page.evaluate(() => window.depth(2))
    const draft = page.getByRole('textbox', { name: 'Draft' })
    await draft.focus()
    await page.evaluate(() => {
      window.notify.open({
        key: 'save',
        message: 'Saving',
        duration: 0,
        onClose: () => window.calls.push('save'),
      })
      window.notify.update('save', { kind: 'toast', type: 'success', message: 'Saved' })
    })
    const toast = page.locator('.au-toast')
    await toast.waitFor()
    const focused = () => draft.evaluate((node) => node === document.activeElement)
    assert.ok(await focused(), 'announcing an update does not steal focus')
    assert.equal(await toast.innerText(), 'Saved')
    assert.equal(await toast.evaluate((node) => node.closest('.au-root').dataset.theme), 'tide')
    assert.equal(
      await toast.evaluate((node) => node.closest('dialog').querySelector('h2').textContent),
      'Inner',
    )
    const dismiss = toast.getByRole('button', { name: 'Close' })
    await dismiss.focus()
    await page.keyboard.press('Escape')
    await toast.waitFor({ state: 'detached' })
    assert.ok(await focused(), 'dismissal returns focus to the draft')
    assert.equal(await draft.inputValue(), '158')
    assert.equal(
      await page.locator('dialog[open]').count(),
      2,
      'Escape dismissed only the focused update',
    )
    assert.deepEqual(await page.evaluate(() => window.calls), ['save'])
    await page.evaluate(() => {
      window.notify.open({ key: 'job', message: 'Working', duration: 0 })
    })
    const closeJob = page.locator('.au-notification').getByRole('button', { name: 'Close' })
    await closeJob.focus()
    await page.evaluate(() => {
      window.notify.update('job', {
        message: 'Finished',
        duration: 500,
        closable: false,
        onClose: () => window.calls.push('job'),
      })
    })
    await page.getByText('Finished', { exact: true }).waitFor()
    assert.equal(await closeJob.count(), 0)
    await page.locator('.au-notification').waitFor({ state: 'detached' })
    assert.deepEqual(await page.evaluate(() => window.calls), ['save', 'job'])
    await page.evaluate(() => {
      for (let i = 0; i < 100; ++i) window.notify.open({ key: 'task', message: 'Task ' + i, duration: 0 })
      window.notify.open({ key: 'job', message: 'Job', duration: 0 })
    })
    const notices = page.locator('.au-notification')
    assert.deepEqual(await notices.allInnerTexts(), ['Task 99', 'Job'])
    for (const depth of [1, 0]) {
      await page.evaluate((level) => window.depth(level), depth)
      await page.waitForTimeout(300)
      assert.equal(await page.locator('dialog[open] .au-notification').count(), depth * 2)
      assert.equal(await notices.count(), 2)
      for (const button of await notices.locator('button').all())
        assert.ok(await button.evaluate(reachable))
    }
    await page.evaluate(() => window.notify.close('task'))
    assert.deepEqual(await notices.allInnerTexts(), ['Job'])
    await page.evaluate(() => window.notify.closeAll())
    assert.equal(await notices.count(), 0)
    await done()
    return 'scoped notification commands preserve focus, deduplicate and follow nested dialogs'
  },
  async documents() {
    const { page, done } = await open(phone, 'notices')
    await page.evaluate(() => {
      window.raise('Workspace')
      window.preview()
    })
    const frame = page.frameLocator('iframe')
    const outside = page.locator('.au-toast').filter({ hasText: 'Workspace' })
    const inside = frame.locator('.au-toast').filter({ hasText: 'Preview saved' })
    await inside.waitFor()
    await outside.waitFor()
    await page.waitForTimeout(300)
    assert.equal((await box(outside)).top, 18)
    assert.equal((await box(inside)).top, 18, 'an embedded notice has its own first row')
    await page.evaluate(() => window.previewOpen(true))
    await frame.locator('dialog[open] .au-toast').waitFor()
    assert.equal(await outside.count(), 1, 'an embedded dialog cannot take over the workspace')
    assert.equal(await frame.locator('.au-toast').count(), 1)
    await page.evaluate(() => window.modal(true))
    await page.locator('dialog[open] .au-toast').waitFor()
    assert.equal(await inside.count(), 1)
    await page.evaluate(() => window.leavePreview())
    await page.waitForTimeout(300)
    assert.ok(await outside.locator('button').evaluate(reachable))
    await outside.locator('button').click()
    assert.equal(await outside.count(), 0)
    await done()
    return 'dialogs and notice queues remain in their own document'
  },
  async viewport() {
    for (const dir of ['ltr', 'rtl']) {
      const { page, done } = await open(phone, 'notices', { dir })
      const session = await page.context().newCDPSession(page)
      try {
        await page.evaluate(() => window.modal(true))
        await page.evaluate(() => {
          const long = ' This is a long message.'.repeat(34)
          window.raise('First' + long)
          window.raise('note next' + long)
        })
        const visible = page.locator(':is(.au-toast, .au-notification):not([data-waiting])')
        await visible.first().waitFor()
        await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 })
        await page.waitForTimeout(350)
        const inside = (node) => {
          const view = window.visualViewport
          const r = node.getBoundingClientRect()
          return (
            r.left >= view.offsetLeft &&
            r.right <= view.offsetLeft + view.width &&
            r.top >= view.offsetTop &&
            r.bottom <= view.offsetTop + view.height
          )
        }
        assert.equal(await page.evaluate(() => visualViewport.width), 195)
        assert.equal(await visible.count(), 1)
        const close = visible.locator('button')
        assert.ok(await close.evaluate(inside), dir + ': close fits the zoomed viewport')
        assert.ok(await close.evaluate(reachable))
        await close.click()
        await page.waitForTimeout(300)
        assert.match(await visible.innerText(), /note next/)
        assert.ok(await close.evaluate(inside))
        // A visual viewport can pan without a resize, or shrink under the keyboard.
        await page.evaluate(() => {
          const view = window.visualViewport
          Object.defineProperties(view, {
            offsetLeft: { configurable: true, value: 143 },
            offsetTop: { configurable: true, value: 221 },
            height: { configurable: true, value: 160 },
          })
          view.dispatchEvent(new Event('scroll'))
        })
        await page.waitForTimeout(300)
        assert.ok(await close.evaluate(inside), dir + ': close follows the panned viewport')
        assert.ok(await visible.evaluate(inside))
        const body = visible.locator('.au-notice > div')
        assert.ok(await body.evaluate((node) => node.scrollHeight > node.clientHeight))
        await page.evaluate(() => {
          const view = window.visualViewport
          for (const key of ['offsetLeft', 'offsetTop', 'height']) delete view[key]
          view.dispatchEvent(new Event('resize'))
        })
        await page.waitForTimeout(300)
        await close.click()
        assert.equal(await visible.count(), 0)
      } finally {
        await session.detach()
        await done()
      }
    }
    return 'close buttons and long messages fit a zoomed, panned or shortened viewport'
  },
  async answers() {
    for (const kind of ['at once', 'late', 'awaited', 'resolved first', 'disabled blinks']) {
      const { page, done } = await open(desktop, 'answers', {}, { kind })
      const target = await box(page.getByRole('button', { name: 'Tomorrow' }))
      await page.getByRole('button', { name: 'Today' }).dblclick()
      // Keep pressing the other answer with the real pointer until it is recorded.
      for (let i = 0; i < 8; i++) {
        await page.mouse.click(target.left + target.width / 2, target.top + target.height / 2)
        await page.waitForTimeout(100)
      }
      assert.match(await page.locator('.au-answer').innerText(), /Today/)
      assert.deepEqual(await page.evaluate(() => window.calls), ['today'], kind + ' sends one answer')
      await done()
    }
    return 'one question takes one answer, however its parent records it'
  },
  async grid() {
    for (const [width, columns] of [
      [1280, 3],
      [800, 2],
      [390, 1],
    ]) {
      const { page, done } = await open({ viewport: { width, height: 800 } })
      const layout = () =>
        page.evaluate(() => [
          new Set([...document.querySelectorAll('.au-card')].map((c) => c.getBoundingClientRect().left))
            .size,
          document.getElementById('after').getBoundingClientRect().top,
        ])
      await page.evaluate(() => window.serve('cards'))
      const served = await layout()
      assert.equal(served[0], columns, width + 'px has the right columns before scripts run')
      await page.evaluate(() => window.hydrate('cards'))
      await page.waitForTimeout(200)
      assert.deepEqual(await layout(), served, width + 'px does not move while hydrating')
      await done()
    }
    return 'responsive grids are right in the server response and stay put'
  },
  async shell() {
    for (const [width, container] of [[390], [600], [767], [768], [992], [1280, 300]]) {
      const { page, done } = await open({ viewport: { width, height: 800 } })
      const name = width + 'px' + (container ? ' with a narrow container' : '')
      const props = { width: container }
      const draft = page.getByRole('textbox', { name: 'Draft' })
      const link = page.getByRole('link', { name: 'Today' })
      await page.evaluate((props) => window.serve('shell', props), props)
      const served = await box(draft)
      assert.equal(await link.count(), width < 768 ? 0 : 1, name + ' offers the navigation once')
      await page.evaluate((props) => window.hydrate('shell', props), props)
      await page.waitForTimeout(200)
      assert.deepEqual(await box(draft), served, name + ' does not move while hydrating')
      if (width < 768) {
        await draft.fill('kept')
        await page.getByRole('button', { name: 'Open navigation' }).click()
        await link.waitFor()
        // Turning the phone brings the side navigation back and ends the drawer.
        await page.setViewportSize({ width: 1024, height: 700 })
        await page.locator('dialog').waitFor({ state: 'detached' })
        assert.equal(await link.count(), 1)
        assert.equal(await draft.inputValue(), 'kept')
      }
      await done()
    }
    return 'the workspace stays put while its navigation moves into the drawer'
  },
  async focus() {
    {
      const { page, done } = await open({ ...desktop, forcedColors: 'active' }, 'fields')
      const outline = (locator) =>
        locator.evaluate((node) => {
          const s = getComputedStyle(node)
          return s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth)
        })
      for (const name of ['input', 'textarea', 'select']) {
        const field = page.getByLabel(name, { exact: true }).first()
        await field.focus()
        assert.ok((await outline(field)) >= 2, name + ' shows focus with forced colours')
      }
      for (const name of ['search', 'tags']) {
        const field = page.getByLabel(name, { exact: true }).first()
        await field.focus()
        assert.ok(
          (await outline(field.locator('xpath=ancestor::*[contains(@class,"au-inline-input")]'))) >= 2,
          name + ' shows focus',
        )
      }
      await page.getByLabel('multi', { exact: true }).first().focus()
      assert.ok((await outline(page.locator('.au-pick-tags').last())) >= 2, 'multi shows focus')
      await page.getByLabel('select', { exact: true }).first().click()
      await page.locator('.au-pick-find input').focus()
      assert.ok((await outline(page.locator('.au-pick-find'))) >= 2, 'the option search shows focus')
      await done()
    }
    return 'every text field keeps a visible focus outline with forced colours'
  },
  async palette() {
    const { page, done } = await open(desktop)
    const inspect = async (name, props) => {
      await page.evaluate((props) => window.show('gallery', props), props)
      await page.locator('#on').waitFor()
      assert.deepEqual(await page.evaluate(weakSpots), [], name + ' stays legible')
    }
    const themes = 'clover lyre amber cloudbell sakura verdant thunder tide glowpost neutral'.split(' ')
    for (const mode of ['light', 'dark'])
      for (const theme of themes) await inspect(theme + ' ' + mode, { theme, mode })
    const pale = {
      ...{ bg: '#fffdf5', surface: '#ffffff', soft: '#fff3cf', text: '#2b2413', muted: '#6b5f45' },
      ...{ line: '#ffffff', gold: '#ffffff', accent: '#e0a93a', primary: '#ffd45e' },
      ...{ 'on-primary': '#2b1a00', success: '#2f6b1e', danger: '#a3202f', focus: '#0b5cad' },
    }
    const special = [
      // Both end points are readable. Interpolating them can put grey on grey.
      ...['light', 'dark'].map((mode) => {
        const surface = mode === 'light' ? '#ffffff' : '#000000'
        return [
          'opposite fills',
          mode,
          {
            ...pale,
            surface,
            bg: surface,
            soft: mode === 'light' ? '#000000' : '#ffffff',
            text: '#757575',
            muted: '#757575',
            danger: '#757575',
            success: '#757575',
            focus: '#757575',
            primary: '#354c66',
            'on-primary': '#ffffff',
            line: '#aaaaaa',
            gold: '#9a6a12',
          },
        ]
      }),
      ['a pale brand', 'light', pale],
      [
        'a grey brand on a grey fill',
        'light',
        {
          ...pale,
          ...{ text: '#080808', soft: '#afafaf', muted: '#111111', primary: '#999999' },
          ...{ success: '#123702', danger: '#610201', focus: '#000000' },
        },
      ],
      ['a line between two and three to one', 'light', { ...pale, line: '#aaaaaa' }],
      [
        'a sunken brand',
        'dark',
        {
          ...{ bg: '#101018', surface: '#1a1a26', soft: '#26263a', text: '#f4f2ff', muted: '#c4c0dc' },
          ...{ line: '#1a1a26', gold: '#1a1a26', accent: '#1a1a26', primary: '#2a2a44' },
          ...{ 'on-primary': '#ffffff', success: '#b6e88f', danger: '#ffa9b1', focus: '#9fd0ff' },
        },
      ],
    ]
    for (const [name, mode, tokens] of special) {
      await inspect(name, { mode, tokens })
      if (name !== 'opposite fills') continue
      const card = page.locator('.au-choice-card').filter({ hasText: 'Selected note' }).first()
      await card.hover()
      // Both endpoints can pass while the pointer transition is grey on grey.
      // Check the transition itself, not just a screenshot after it ends.
      const activePaint = (node) =>
        node.getAnimations().some((a) => a.transitionProperty === 'background-color')
      assert.equal(await card.evaluate(activePaint), false, 'no unsafe hover blend')
      await page.mouse.move(1, 1)
      assert.equal(await card.evaluate(activePaint), false, 'no unsafe return blend')
      assert.deepEqual(await page.evaluate(weakSpots), [])
    }
    // Random colours that a character pack may legally bring. The seed is fixed.
    let seed = 20261225
    const random = () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32
    const hex = (rgb) =>
      '#' +
      rgb
        .map((v) =>
          Math.min(255, Math.max(0, Math.round(v)))
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    const near = (low, high, spread) => {
      const middle = low + random() * (high - low)
      return hex([0, 1, 2].map(() => middle + (random() - 0.5) * spread))
    }
    let packs = 0
    for (const mode of ['light', 'dark'])
      for (let found = 0; found < 20;) {
        const fill = () => (mode === 'light' ? near(170, 255, 40) : near(5, 85, 40))
        const ink = () => (mode === 'light' ? near(5, 90, 70) : near(170, 255, 70))
        const any = () => near(0, 255, 510)
        const tokens = {
          ...{ bg: fill(), surface: fill(), soft: fill(), text: ink(), muted: ink(), focus: ink() },
          ...{ success: ink(), danger: ink(), line: any(), gold: any(), accent: any(), primary: any() },
          'on-primary': random() < 0.5 ? '#ffffff' : '#000000',
        }
        if (!(await page.evaluate(([t, m]) => window.allowed(t, m), [tokens, mode]))) continue
        await inspect('pack ' + JSON.stringify(tokens), { mode, tokens })
        found++
        packs++
      }
    await done()
    return (
      'text, icons and control edges are legible in ' +
      themes.length * 2 +
      ' built-in looks and ' +
      (packs + special.length) +
      ' others'
    )
  },
  async companion() {
    {
      const { page, done } = await open(phone, 'pet')
      const pet = page.locator('.au-companion')
      assert.equal(await pet.getAttribute('data-placement'), 'inline')
      assert.equal(await pet.getByRole('button', { name: /机甲|Suit up|Remove armor/ }).count(), 0)
      assert.ok(apart(await box(pet), await box(page.locator('#last'))))
      assert.ok(await page.locator('#last').evaluate(reachable), 'nothing covers the page by default')
      await done()
    }
    return 'a companion without a mode stays out of the way'
  },
}

// Pass names to run some checks, for example: layers-browser.mjs notices room
const wanted = process.argv.slice(2)
try {
  const unknown = wanted.filter((name) => !Object.hasOwn(checks, name))
  assert.deepEqual(unknown, [], 'Unknown check. Choose from ' + Object.keys(checks).join(', '))
  const chosen = wanted.length ? [...new Set(wanted)] : Object.keys(checks)
  for (const name of chosen) console.log('PASS ' + (await checks[name]()))
  console.log(chosen.length + ' of ' + Object.keys(checks).length + ' checks ran')
} finally {
  await browser.close()
}
