import * as React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { ThemeProvider, themeNames, type ThemeName } from '../../packages/ui/src/provider'
import { Table, type Column } from '../../packages/ui/src/table'
import '../../packages/ui/src/table/style.css'
import '../../packages/themes/src/style.css'

type RecordRow = {
  id: number
  count: number
  group: number
  [key: string]: number
}
const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve))
// Wait until the next animation frame after the first paint opportunity.
// This measures wall time in the page, not the cost of browser automation.
async function settled() {
  await nextFrame()
  await nextFrame()
}
let rows: RecordRow[] = []
let columns: Column<RecordRow>[] = []
let root: Root | undefined
let parent: HTMLDivElement | undefined
let virtual = true
function dataset(n: number, w: number, virtualize: boolean) {
  virtual = virtualize
  rows = Array.from({ length: n }, (_, id) => {
    const row: RecordRow = { id, count: (id * 7919 + 13) % n, group: id % 2 }
    for (let c = 3; c < w; c++) row['f' + c] = id * 100 + c
    return row
  })
  columns = Array.from({ length: w }, (_, c) => ({
    title: ['ID', 'Count', 'Group'][c] ?? 'F' + c,
    dataIndex: ['id', 'count', 'group'][c] ?? 'f' + c,
    width: 140,
    fixed: c <= 1 ? 'left' : c === w - 1 ? 'right' : undefined,
    sorter: c === 1,
    filters:
      c === 2
        ? [
            { text: 'Even', value: 0 },
            { text: 'Odd', value: 1 },
          ]
        : undefined,
  }))
}
// Retained if Table keeps a callback alive across unmounts. The benchmark
// counts these objects in a full heap snapshot, never via a strong registry.
class TableCycleLease {
  selection: React.Key[] = []
  onChange = (keys: React.Key[]) => {
    this.selection = keys
  }
}
function Harness({
  theme,
  mode,
  locale,
}: {
  theme: ThemeName
  mode: 'light' | 'dark' | 'system'
  locale: string
}) {
  const [lease] = React.useState(() => new TableCycleLease())
  return (
    <ThemeProvider theme={theme} locale={locale} mode={mode}>
      <Table<RecordRow>
        columns={columns}
        dataSource={rows}
        rowKey="id"
        rowSelection={{ onChange: lease.onChange }}
        virtual={virtual}
        height={480}
        rowHeight={40}
        overscan={4}
      />
    </ThemeProvider>
  )
}
async function appearance(theme: ThemeName, mode: 'light' | 'dark' | 'system', locale: string) {
  flushSync(() => root!.render(<Harness {...{ theme, mode, locale }} />))
  await settled()
}
function mount() {
  parent = document.createElement('div')
  document.body.appendChild(parent)
  parent.style.width = '1202px'
  root = createRoot(parent)
  return appearance('clover', 'light', 'en-US')
}
function dispose() {
  root?.unmount()
  parent?.remove()
  parent = undefined
  root = undefined
}
const view = () => document.querySelector<HTMLDivElement>('.au-table-scroll')!
const get = <T extends HTMLElement>(q: string) => view().querySelector<T>(q)!
function scrollToPart(x: number, y: number) {
  const v = view()
  v.scrollLeft = Math.round((v.scrollWidth - v.clientWidth) * x)
  v.scrollTop = Math.round((v.scrollHeight - v.clientHeight) * y)
}
async function scroll(x: number, y: number) {
  scrollToPart(x, y)
  await settled()
}
async function responsiveMount(virtualize: boolean, selectable: boolean) {
  dataset(40, 12, virtualize)
  const last = columns[columns.length - 1]
  last.title = 'Action'
  last.render = (_: number, row: RecordRow) => (
    <button
      type="button"
      onClick={(e) => {
        e.currentTarget.dataset.clicked = 'yes'
      }}
    >
      Edit {row.id}
    </button>
  )
  parent = document.createElement('div')
  document.body.appendChild(parent)
  parent.style.width = '1202px'
  root = createRoot(parent)
  flushSync(() =>
    root!.render(
      <ThemeProvider locale="en-US">
        <Table
          columns={columns}
          dataSource={rows}
          rowKey="id"
          rowSelection={selectable ? {} : undefined}
          virtual={virtualize}
          height={480}
          rowHeight={40}
        />
      </ThemeProvider>,
    ),
  )
  await settled()
}
async function resize(width: number) {
  parent!.style.width = width + 2 + 'px'
  // ResizeObserver notifications and any resulting scroll corrections
  // reach React in separate frames.
  await settled()
  await settled()
}
async function cycle() {
  await mount()
  await scroll(0.5, 0.5)
  await appearance('amber', 'dark', 'zh-CN')
  await scroll(1, 1)
  await appearance('sakura', 'system', 'en-US')
  dispose()
}
function status() {
  const v = view()
  const vBox = v.getBoundingClientRect()
  const trs = Array.from(v.querySelectorAll<HTMLTableRowElement>('tr[data-row-key]'))
  const ids = trs.map((r) => Number(r.dataset.rowKey))
  const inView = trs.filter((tr) => {
    const rect = tr.getBoundingClientRect()
    return rect.bottom > vBox.top + 48 && rect.top < vBox.bottom
  })
  const onScreen = inView.map((tr) => Number(tr.dataset.rowKey))
  const cols = Array.from(v.querySelectorAll<HTMLTableCellElement>('th[data-column]'))
  const fix = cols.filter((th) => th.dataset.fixed)
  const fixedAt = fix.map((th) => th.getBoundingClientRect().x - vBox.x)
  const aligned = inView.every((tr) =>
    Array.from(tr.querySelectorAll<HTMLTableCellElement>('td[data-column]')).every((td) => {
      const c = Number(td.dataset.column)
      return (
        td.innerText === String(rows[Number(tr.dataset.rowKey)][columns[c].dataIndex!]) &&
        Math.abs(td.getBoundingClientRect().x - cols[c].getBoundingClientRect().x) < 1
      )
    }),
  )
  const selected = trs
    .filter((tr) => tr.querySelector<HTMLInputElement>('input')!.checked)
    .map((tr) => Number(tr.dataset.rowKey))
  return {
    ids,
    onScreen,
    total: Number(v.querySelector('table')!.getAttribute('aria-rowcount')) - 1,
    selected,
    aligned,
    fixedAt,
    width: v.clientWidth,
    height: v.clientHeight - 48,
    x: v.scrollLeft,
    y: v.scrollTop,
    columnCount: inView[0]?.querySelectorAll('td').length ?? 0,
    locale: parent!.firstElementChild!.getAttribute('lang'),
    theme: parent!.firstElementChild!.getAttribute('data-theme'),
    mode: parent!.firstElementChild!.getAttribute('data-mode'),
    checked: get<HTMLInputElement>('thead input').indeterminate,
    checkLabel: get<HTMLInputElement>('thead input').getAttribute('aria-label'),
  }
}
async function action(type: string) {
  switch (type) {
    case 'select':
      get<HTMLInputElement>('tbody input').click()
      break
    case 'sort':
      get<HTMLElement>('.au-table-order').click()
      break
    case 'filter':
    case 'clear': {
      const select = get<HTMLSelectElement>('.au-table-filter select')
      select.value = type === 'filter' ? '0' : '-1'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      break
    }
  }
  await settled()
}
async function sample() {
  const time = async (task: () => Promise<void>) => {
    await nextFrame()
    const start = performance.now()
    await task()
    return Math.round((performance.now() - start) * 100) / 100
  }
  const mountMs = await time(mount)
  const selectMs = await time(() => action('select'))
  const sortMs = await time(() => action('sort'))
  const filterMs = await time(() => action('filter'))
  await action('clear')
  const themeMs = await time(() => appearance('amber', 'dark', 'zh-CN'))
  const intervals: number[] = []
  let t = await nextFrame()
  for (let k = 1; k <= 24; k++) {
    const portion = 1 - Math.abs(k - 12) / 12
    scrollToPart(portion, portion)
    const end = await nextFrame()
    intervals.push(Math.round((end - t) * 100) / 100)
    t = end
  }
  await settled()
  dispose()
  return { mountMs, selectMs, sortMs, filterMs, themeMs, intervals }
}
const fixture = {
  themeNames,
  responsiveMount,
  resize,
  dataset,
  appearance,
  mount,
  dispose,
  cycle,
  status,
  scroll,
  action,
  sample,
  settled,
}
Object.assign(window, { fixture })
