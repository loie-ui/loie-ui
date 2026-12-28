import * as React from 'react'
import { afterEach, expect, expectTypeOf, it, vi } from 'vitest'
import { cleanup, fireEvent, render, act } from '@testing-library/react'
import { type FilterValue, type TableQuery, type Column, Table } from '../../packages/ui/src/table'
import { ThemeProvider } from '../../packages/ui/src/provider'
import { RemoteTableDemo } from '../../site/remote-table'

type RecordRow = { id: string; label: string; minutes: number; active: boolean; memo?: string }
const pageRows: readonly RecordRow[] = [
  { id: 't5', label: 'Open', minutes: 50, active: false },
  { id: 't6', label: 'Review', minutes: 10, active: true },
]
const columns: Column<RecordRow>[] = [
  { title: 'ID', dataIndex: 'id' },
  { title: 'Minutes', dataIndex: 'minutes', sorter: true },
  {
    title: 'State',
    dataIndex: 'active',
    filters: [
      { text: 'Active', value: true },
      { text: 'Closed', value: false },
    ],
  },
]
const original = location.href
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  history.replaceState({}, '', original)
})
function ids(container: HTMLElement) {
  return Array.from(container.querySelectorAll('tr[data-row-key]'), (tr) =>
    tr.getAttribute('data-row-key'),
  )
}
it('uses server rows as given, exposes total and absolute indices, and emits one complete query per action', () => {
  const localSort = vi.fn(() => 0),
    localFilter = vi.fn(() => false)
  const testColumns: Column<RecordRow>[] = [
    columns[0],
    { ...columns[1], sorter: localSort },
    { ...columns[2], onFilter: localFilter },
  ]
  const q: TableQuery = {
    current: 3,
    pageSize: 2,
    sort: { key: 'minutes', order: 'ascend' },
    filters: { active: false },
  }
  const request = vi.fn(),
    selection = vi.fn(),
    onRow = vi.fn()
  const v = render(
    <ThemeProvider locale="en-US">
      <Table
        remote
        columns={testColumns}
        dataSource={pageRows}
        pagination={{ current: q.current, pageSize: q.pageSize, total: 1234 }}
        sort={q.sort}
        filters={q.filters}
        onQueryChange={request}
        rowSelection={{ onChange: selection }}
        onRowClick={onRow}
      />
    </ThemeProvider>,
  )
  expect(ids(v.container)).toEqual(['t5', 't6'])
  expect(localSort).not.toHaveBeenCalled()
  expect(localFilter).not.toHaveBeenCalled()
  expect(v.getByRole('table').getAttribute('aria-rowcount')).toBe('1235')
  expect(v.getByText('1,234 records')).toBeTruthy()
  expect(v.getByText('t5').closest('tr')?.getAttribute('aria-rowindex')).toBe('6')
  fireEvent.click(v.getByText('t5'))
  expect(onRow).toHaveBeenCalledWith(pageRows[0], 4)
  fireEvent.click(v.getByLabelText('Select current page'))
  expect(selection).toHaveBeenCalledWith(['t5', 't6'], pageRows)
  fireEvent.click(v.getByLabelText('Page 4'))
  fireEvent.click(v.getByLabelText('Sort Minutes'))
  fireEvent.change(v.getByLabelText('Filter State'), { target: { value: '0' } })
  expect(request.mock.calls).toEqual([
    [{ ...q, current: 4 }, 'page'],
    [{ ...q, current: 1, sort: { key: 'minutes', order: 'descend' } }, 'sort'],
    [{ ...q, current: 1, filters: { active: true } }, 'filter'],
  ])
  expect(v.getByLabelText('Page 3').getAttribute('aria-current')).toBe('page')
  expect(v.getByText('Minutes').closest('th')?.getAttribute('aria-sort')).toBe('ascending')
  expect((v.getByLabelText('Filter State') as HTMLSelectElement).value).toBe('1')
})
it('preserves keys on remote page changes, selects only the current page and never caches old records', () => {
  const onChange = vi.fn()
  const fixture = (page: number, rows: readonly RecordRow[]) => (
    <Table
      remote
      pagination={{ current: page, total: 12, pageSize: 2 }}
      columns={columns}
      dataSource={rows}
      rowSelection={{ onChange }}
    />
  )
  const v = render(fixture(3, pageRows))
  fireEvent.click(v.getByLabelText('选择行 t5'))
  const fourth = pageRows.map((r, i) => ({ ...r, id: 't' + (i + 7) }))
  v.rerender(fixture(4, fourth))
  fireEvent.click(v.getByLabelText('全选本页'))
  expect(onChange).toHaveBeenLastCalledWith(['t5', 't7', 't8'], fourth)
  v.rerender(fixture(3, pageRows))
  expect((v.getByLabelText('选择行 t5') as HTMLInputElement).checked).toBe(true)
  fireEvent.click(v.getByLabelText('选择行 t5'))
  expect(onChange).toHaveBeenLastCalledWith(['t7', 't8'], [])
})
it('keeps a known current server page while its total is pending and handles empty responses', () => {
  const v = render(
    <Table remote pagination={{ current: 3, pageSize: 2 }} columns={columns} dataSource={[]} loading />,
  )
  expect(v.getByRole('table').getAttribute('aria-rowcount')).toBe('-1')
  expect(v.getByLabelText('第 3 页').getAttribute('aria-current')).toBe('page')
  v.rerender(
    <Table remote pagination={{ current: 3, pageSize: 2, total: 0 }} columns={columns} dataSource={[]} />,
  )
  expect(v.getByText('共 0 条')).toBeTruthy()
  expect(v.getByText('暂无数据')).toBeTruthy()
  expect((v.getByLabelText('下一页') as HTMLButtonElement).disabled).toBe(true)
})
it('applies controlled local filters and sort changes without user callbacks during restoration', () => {
  const change = vi.fn(),
    filter = vi.fn()
  const fixture = (status: FilterValue | undefined) => (
    <Table
      columns={columns}
      dataSource={pageRows}
      sort={{ key: 'minutes', order: 'ascend' }}
      filters={status == null ? {} : { active: status }}
      onFilterChange={filter}
      onQueryChange={change}
    />
  )
  const v = render(fixture(false))
  expect(ids(v.container)).toEqual(['t5'])
  v.rerender(fixture(undefined))
  expect(ids(v.container)).toEqual(['t6', 't5'])
  v.rerender(fixture(true))
  expect(ids(v.container)).toEqual(['t6'])
  expect(change).not.toHaveBeenCalled()
  fireEvent.change(v.getByLabelText('筛选 State'), { target: { value: '-1' } })
  expect(filter).toHaveBeenCalledWith({})
  expect(ids(v.container)).toEqual(['t6'])
})
it('infers render values by field and uses undefined on computed columns', () => {
  const typed: Column<RecordRow>[] = [
    {
      title: 'M',
      dataIndex: 'minutes',
      render: (m) => {
        expectTypeOf(m).toEqualTypeOf<number>()
        return m.toFixed(1)
      },
    },
    {
      title: 'Optional',
      dataIndex: 'memo',
      render: (m) => {
        expectTypeOf(m).toEqualTypeOf<string | undefined>()
        return m ?? '—'
      },
    },
    {
      title: 'Computed',
      key: 'computed',
      render: (v, r) => {
        expectTypeOf(v).toEqualTypeOf<undefined>()
        return r.label
      },
    },
  ]
  const v = render(<Table dataSource={pageRows} columns={typed} />)
  expect(v.getByText('50.0')).toBeTruthy()
  expect(v.getAllByText('—')).toHaveLength(2)
  expect(v.getByText('Review')).toBeTruthy()
})
it('drops lower-priority fields at the container edge without re-sorting, then restores them', () => {
  const getWidth = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get')
  const originalObserver = globalThis.ResizeObserver
  vi.stubGlobal('ResizeObserver', undefined)
  try {
    getWidth.mockReturnValue(900)
    const compare = vi.fn((a: RecordRow, b: RecordRow) => a.minutes - b.minutes)
    const scoped: Column<RecordRow>[] = [
      { title: 'ID', dataIndex: 'id', width: 80 },
      { title: 'Minutes', dataIndex: 'minutes', width: 140, sorter: compare, priority: 1 },
      { title: 'State', dataIndex: 'active', width: 120, priority: 2 },
      { title: 'Owner', dataIndex: 'memo', hidden: true },
      { title: 'Action', key: 'view', width: 72, render: (_, row) => <button>{row.label}</button> },
    ]
    const v = render(
      <ThemeProvider locale="en-US">
        <Table columns={scoped} dataSource={pageRows} />
      </ThemeProvider>,
    )
    fireEvent.click(v.getByLabelText('Sort Minutes'))
    expect(v.queryByText('Owner')).toBeNull()
    expect(ids(v.container)).toEqual(['t6', 't5'])
    const sorted = compare.mock.calls.length
    getWidth.mockReturnValue(272)
    fireEvent(window, new Event('resize'))
    expect(v.queryByLabelText('Sort Minutes')).toBeNull()
    expect(v.getByText('State')).toBeTruthy()
    expect(v.getByLabelText('Clear sort Minutes')).toBeTruthy()
    getWidth.mockReturnValue(180)
    fireEvent(window, new Event('resize'))
    expect(v.queryByText('State')).toBeNull()
    expect(v.getByText('Action')).toBeTruthy()
    expect(compare.mock.calls.length).toBe(sorted)
    fireEvent.click(v.getByLabelText('Clear sort Minutes'))
    expect(ids(v.container)).toEqual(['t5', 't6'])
    getWidth.mockReturnValue(900)
    fireEvent(window, new Event('resize'))
    expect(v.getByText('State')).toBeTruthy()
    expect(v.getByLabelText('Sort Minutes')).toBeTruthy()
  } finally {
    cleanup()
    getWidth.mockRestore()
    vi.unstubAllGlobals()
    expect(globalThis.ResizeObserver).toBe(originalObserver)
  }
})
const settle = async (ms = 400) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}
it('loads one remote page, restores hash state, preserves selection and rejects late responses', async () => {
  vi.useFakeTimers()
  history.replaceState({}, '', '#/components/Table?rtPage=3&keep=1')
  const v = render(
    <React.StrictMode>
      <ThemeProvider locale="en-US">
        <RemoteTableDemo />
      </ThemeProvider>
    </React.StrictMode>,
  )
  await settle()
  expect(ids(v.container)).toEqual(['T-413', 'T-414', 'T-415', 'T-416', 'T-417', 'T-418'])
  fireEvent.click(v.getByLabelText('Select row T-413'))
  fireEvent.click(v.getByRole('switch'))
  fireEvent.click(v.getByLabelText('Page 4'))
  expect(location.hash).toContain('rtPage=4')
  expect(location.hash).toContain('keep=1')
  fireEvent.click(v.getByRole('switch'))
  fireEvent.click(v.getByLabelText('Sort ID'))
  await settle(2000)
  expect(ids(v.container)[0]).toBe('T-401')
  expect(v.getByText('Selected across pages').querySelector('b')?.textContent).toBe('1')
  history.replaceState({}, '', '#/components/Table?rtPage=3')
  fireEvent(window, new PopStateEvent('popstate'))
  await settle()
  expect((v.getByLabelText('Select row T-413') as HTMLInputElement).checked).toBe(true)
  fireEvent.change(v.getByLabelText('Filter State'), { target: { value: '1' } })
  await settle()
  expect(location.hash).toContain('rtStatus=active')
  expect(ids(v.container)[0]).toBe('T-402')
  fireEvent.click(v.getByText('Simulate error'))
  await settle()
  expect(v.getByRole('alert')).toBeTruthy()
  fireEvent.click(v.getByText('Retry'))
  await settle()
  expect(ids(v.container)[0]).toBe('T-402')
  fireEvent.click(v.getByText('Refresh'))
  fireEvent.click(v.getByText('Cancel request'))
  await settle()
  expect(v.getByText('Request cancelled.')).toBeTruthy()
  fireEvent.click(v.getByText('Retry'))
  v.unmount()
  expect(vi.getTimerCount()).toBe(0)
})
