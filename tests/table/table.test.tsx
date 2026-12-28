import * as React from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { ThemeProvider } from '../../packages/ui/src/provider'
import { Select } from '../../packages/ui/src/picker'
import { Table, type Column } from '../../packages/ui/src/table'
afterEach(cleanup)
const dataSource = [
  { id: 'r1', name: 'Lantern', cost: 9 },
  { id: 'r2', name: 'Map', cost: 40 },
  { id: 'r3', name: 'Compass', cost: 15 },
]
type Item = (typeof dataSource)[number]
it('edits an inline picker without activating its row', () => {
  const opened = vi.fn(),
    edited = vi.fn()
  const view = render(
    <Table
      dataSource={dataSource.slice(0, 1)}
      columns={[
        { title: 'Name', dataIndex: 'name' },
        {
          title: 'Zone',
          key: 'zone',
          render: () => (
            <Select
              options={[
                { label: 'East', value: 'a' },
                { label: 'West', value: 'b' },
              ]}
              onChange={edited}
            />
          ),
        },
      ]}
      onRowClick={opened}
    />,
  )
  fireEvent.click(view.getByRole('combobox'))
  fireEvent.click(view.getByRole('listbox').querySelectorAll('.au-pick-label')[1])
  expect(edited.mock.calls).toEqual([['b']])
  expect(opened).not.toHaveBeenCalled()
  fireEvent.click(view.getByText('Lantern'))
  expect(opened.mock.calls).toEqual([[dataSource[0], 0]])
})

const columns: Column<Item>[] = [
  { title: 'Name', dataIndex: 'name', fixed: 'left' },
  {
    title: 'Cost',
    dataIndex: 'cost',
    sorter: true,
    filters: [{ text: 'At least 10', value: 10 }],
    onFilter: (value, r) => r.cost >= Number(value),
  },
]
it('keeps checked, disabled and active rows independent across pages', () => {
  const onChange = vi.fn(),
    onRowClick = vi.fn()
  const view = render(
    <ThemeProvider locale="en-US">
      <Table
        columns={columns}
        dataSource={dataSource}
        activeRowKey="r2"
        onRowClick={onRowClick}
        rowSelection={{ onChange, disabled: (r) => r.id === 'r2' }}
        pagination={{ pageSize: 2 }}
      />
    </ThemeProvider>,
  )
  const previous = view.getByLabelText('Previous page') as HTMLButtonElement
  expect(previous.disabled).toBe(true)
  fireEvent.click(view.getByLabelText('Select current page'))
  expect(onChange).toHaveBeenCalledWith(['r1'], [dataSource[0]])
  expect(onRowClick).not.toHaveBeenCalled()
  const active = view.getByText('Map').closest('tr')!
  expect(active.getAttribute('aria-current')).toBe('true')
  expect(active.dataset.selected).toBeUndefined()
  fireEvent.keyDown(active, { key: 'Enter' })
  expect(onRowClick).toHaveBeenCalledWith(dataSource[1], 1)
  fireEvent.click(view.getByLabelText('Next page'))
  expect((view.getByLabelText('Next page') as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(view.getByLabelText('Select current page'))
  expect(onChange).toHaveBeenLastCalledWith(['r1', 'r3'], [dataSource[0], dataSource[2]])
  fireEvent.click(previous)
  expect((view.getByLabelText('Select row r1') as HTMLInputElement).checked).toBe(true)
})
it('does not mutate input data or controlled selection, including hidden rows', () => {
  const onChange = vi.fn(),
    selectedRowKeys = Object.freeze(['r1'])
  const view = render(
    <Table
      columns={columns}
      dataSource={Object.freeze(dataSource)}
      rowSelection={{ selectedRowKeys, onChange }}
    />,
  )
  const selectAll = view.getByLabelText('全选筛选结果') as HTMLInputElement
  expect(selectAll.indeterminate).toBe(true)
  fireEvent.click(view.getByLabelText('排序 Cost'))
  expect(
    view
      .getAllByRole('row')
      .slice(1)
      .map((row) => row.getAttribute('data-row-key')),
  ).toEqual(['r1', 'r3', 'r2'])
  fireEvent.change(view.getByLabelText('筛选 Cost'), {
    target: { value: '0' },
  })
  expect(view.queryByText('Lantern')).toBeNull()
  fireEvent.click(selectAll)
  expect(onChange).toHaveBeenCalledWith(['r1', 'r3', 'r2'], dataSource)
  expect((view.getByLabelText('选择行 r2') as HTMLInputElement).checked).toBe(false)
  fireEvent.change(view.getByLabelText('筛选 Cost'), {
    target: { value: '-1' },
  })
  expect(selectAll.indeterminate).toBe(true)
})
it('uses the active locale dictionary and keeps the window bounded', () => {
  const data = Array.from({ length: 10000 }, (_, i) => ({
    id: String(i),
    name: 'Row ' + i,
    cost: i,
  }))
  const view = render(
    <ThemeProvider locale="de-DE" messages={{ 'Data table': 'Tabelle' }}>
      <Table columns={columns} dataSource={data} virtual height={100} rowHeight={40} overscan={2} />
    </ThemeProvider>,
  )
  expect(view.getByRole('table', { name: 'Tabelle' }).getAttribute('aria-rowcount')).toBe('10001')
  const scroller = view.getByRole('region')
  expect(view.getAllByRole('row').length).toBe(6)
  fireEvent.scroll(scroller, { target: { scrollTop: 20000 } })
  expect(view.getByText('Row 500')).toBeTruthy()
  expect(view.getAllByRole('row').length).toBe(8)
})

it('drops removed local selections on data replacement without resurrecting them on a later fetch', () => {
  const onChange = vi.fn()
  const fixture = (rows: readonly Item[]) => (
    <Table columns={columns} dataSource={rows} rowSelection={{ onChange }} />
  )
  const v = render(fixture(dataSource.slice(0, 2)))
  fireEvent.click(v.getByLabelText('选择行 r1'))
  v.rerender(fixture(dataSource.slice(1)))
  expect(onChange).toHaveBeenCalledTimes(1)
  fireEvent.click(v.getByLabelText('选择行 r2'))
  expect(onChange).toHaveBeenLastCalledWith(['r2'], [dataSource[1]])
  v.rerender(fixture(dataSource))
  expect((v.getByLabelText('选择行 r1') as HTMLInputElement).checked).toBe(false)
  expect((v.getByLabelText('选择行 r2') as HTMLInputElement).checked).toBe(true)
  v.rerender(fixture([]))
  v.rerender(fixture(dataSource))
  expect((v.getByLabelText('选择行 r2') as HTMLInputElement).checked).toBe(false)
})
it('keeps locally filtered and paginated keys across user sort changes', () => {
  const onChange = vi.fn(),
    onSortChange = vi.fn()
  const fixture = (locale: string) => (
    <ThemeProvider locale={locale}>
      <Table
        dataSource={[...dataSource]}
        columns={columns}
        pagination={{ pageSize: 1 }}
        rowSelection={{ onChange }}
        onSortChange={onSortChange}
      />
    </ThemeProvider>
  )
  const v = render(fixture('zh-CN'))
  fireEvent.click(v.getByLabelText('选择行 r1'))
  fireEvent.change(v.getByLabelText('筛选 Cost'), { target: { value: '0' } })
  fireEvent.click(v.getByLabelText('下一页'))
  fireEvent.click(v.getByLabelText('选择行 r3'))
  expect(onChange).toHaveBeenLastCalledWith(['r1', 'r3'], [dataSource[0], dataSource[2]])
  fireEvent.change(v.getByLabelText('筛选 Cost'), { target: { value: '-1' } })
  expect((v.getByLabelText('选择行 r1') as HTMLInputElement).checked).toBe(true)
  expect(onSortChange).not.toHaveBeenCalled()
  fireEvent.click(v.getByLabelText('排序 Cost'))
  v.rerender(fixture('en-US'))
  expect(onSortChange.mock.calls).toEqual([['cost', 'ascend']])
  fireEvent.click(v.getByLabelText('Sort Cost'))
  fireEvent.click(v.getByLabelText('Sort Cost'))
  expect(onSortChange.mock.calls).toEqual([
    ['cost', 'ascend'],
    ['cost', 'descend'],
    ['cost', null],
  ])
})
it('lets a controlled owner keep off-page keys and reports only records in the supplied subset', () => {
  const onChange = vi.fn()
  const selectedRowKeys = Object.freeze(['r1'])
  const v = render(
    <Table
      columns={columns}
      dataSource={dataSource.slice(1)}
      rowSelection={{ selectedRowKeys, onChange }}
    />,
  )
  fireEvent.click(v.getByLabelText('选择行 r2'))
  expect(onChange).toHaveBeenCalledWith(['r1', 'r2'], [dataSource[1]])
  expect((v.getByLabelText('选择行 r2') as HTMLInputElement).checked).toBe(false)
  expect(selectedRowKeys).toEqual(['r1'])
})

it('preserves table-owned checkboxes and mixed header when an enclosing form resets', () => {
  const fixture = (keys?: string[]) => (
    <form aria-label="Batch">
      <Table columns={columns} dataSource={dataSource} rowSelection={{ selectedRowKeys: keys }} />
    </form>
  )
  const v = render(fixture([]))
  const form = v.getByRole('form') as HTMLFormElement
  const selectAll = v.getByLabelText('全选筛选结果') as HTMLInputElement
  const first = v.getByLabelText('选择行 r1') as HTMLInputElement
  v.rerender(fixture(['r1']))
  form.reset()
  expect(first.getAttribute('aria-checked')).toBe('true')
  expect(first.checked).toBe(true)
  expect(selectAll.indeterminate).toBe(true)
  v.rerender(fixture(['r1', 'r2', 'r3']))
  form.reset()
  expect(selectAll.checked).toBe(true)
  expect(selectAll.indeterminate).toBe(false)
  v.rerender(fixture([]))
  form.reset()
  expect(first.checked).toBe(false)
  expect(selectAll.checked).toBe(false)
  v.rerender(fixture())
  fireEvent.click(first)
  form.reset()
  expect(first.checked).toBe(true)
  expect(selectAll.indeterminate).toBe(true)
})
it('keeps the native filter in sync with filtered rows after external form resets', () => {
  const fixture = (filters: Column<Item>['filters']) => (
    <form aria-label="Search">
      <Table
        columns={[columns[0], { title: 'Cost', dataIndex: 'cost', filters }]}
        dataSource={dataSource}
      />
    </form>
  )
  const a = { text: 'Low', value: 9 },
    b = { text: 'High', value: 40 }
  const v = render(fixture([a, b]))
  const form = v.getByRole('form') as HTMLFormElement
  const select = v.getByLabelText('筛选 Cost') as HTMLSelectElement
  fireEvent.change(select, { target: { value: '1' } })
  form.reset()
  expect(select.value).toBe('1')
  expect(v.getByText('Map')).toBeTruthy()
  expect(v.queryByText('Lantern')).toBeNull()
  v.rerender(fixture([b, a]))
  form.reset()
  expect(select.value).toBe('0')
  expect(v.getByText('Map')).toBeTruthy()
  expect(v.queryByText('Lantern')).toBeNull()
  fireEvent.change(select, { target: { value: '-1' } })
  form.reset()
  expect(select.value).toBe('-1')
  expect(v.getAllByRole('row')).toHaveLength(4)
})
