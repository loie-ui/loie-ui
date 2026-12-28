import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, within } from '@testing-library/react'
import { AttributeSelect, Cascader, MultiSelect, Select, TreeSelect } from '@loie-ui/react'

afterEach(cleanup)
const options = [
  { value: 'a', label: 'Alpha', group: 'Letters' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma', disabled: true },
]
const tree = [{ value: 'group', label: 'Group', children: options }]

it.each([false, true])('selects once inside an enclosing label (showSearch=%s)', (showSearch) => {
  const clicked = vi.fn()
  const changed = vi.fn()
  const open = vi.fn()
  const view = render(
    <form>
      <label htmlFor="field">
        <span>Field</span>
        <Select
          id="field"
          name="letter"
          options={options}
          placeholder="Choose"
          showSearch={showSearch}
          allowClear
          onClick={clicked}
          onChange={changed}
          onOpenChange={open}
        />
      </label>
    </form>,
  )
  const field = view.container.querySelector('select')!
  fireEvent.click(view.getByText('Field'))
  const popup = within(view.container.querySelector<HTMLElement>('.au-pick-popup')!)
  fireEvent.click(popup.getByText('Letters'))
  fireEvent.click(popup.getByText('Gamma'))
  expect(changed).not.toHaveBeenCalled()
  expect(open.mock.calls).toEqual([[true]])
  fireEvent.click(popup.getByText('Beta'))
  expect(open.mock.calls).toEqual([[true], [false]])
  expect(changed.mock.calls).toEqual([['b']])
  expect(new FormData(field.form!).get('letter')).toBe('b')
  fireEvent.click(view.getByRole('button', { name: '清除选择' }))
  expect(changed.mock.calls).toEqual([['b'], ['']])
  expect(clicked).toHaveBeenCalledTimes(1)
  expect(field.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(field)
})

it('keeps search open through multi-select, blocked options and summary clicks', () => {
  const changed = vi.fn()
  const view = render(
    <label>
      Letters
      <MultiSelect options={options} maxCount={1} showSearch onChange={changed} />
    </label>,
  )
  const field = view.container.querySelector('select')!
  fireEvent.click(field)
  const popup = within(view.container.querySelector<HTMLElement>('.au-pick-popup')!)
  const search = popup.getByRole('combobox')
  fireEvent.click(search)
  fireEvent.click(popup.getByText('Alpha'))
  fireEvent.click(popup.getByText('Beta'))
  fireEvent.click(popup.getByText(/已选/))
  expect(changed.mock.calls).toEqual([[['a']]])
  expect(document.activeElement).toBe(search)
  expect(field.getAttribute('aria-expanded')).toBe('true')
  fireEvent.click(popup.getByText('完成'))
  expect(field.getAttribute('aria-expanded')).toBe('false')
})

it.each(['tree', 'cascade'])('expands %s without reactivating a wrapping label', (kind) => {
  const changed = vi.fn()
  const view = render(
    <label>
      Location
      {kind === 'tree' ? (
        <TreeSelect options={tree} placeholder="Choose" onChange={changed} />
      ) : (
        <Cascader options={tree} placeholder="Choose" onChange={changed} />
      )}
    </label>,
  )
  const field = view.container.querySelector('select')!
  fireEvent.click(field)
  fireEvent.click(view.container.querySelector('.au-pick-expander')!)
  expect(changed).not.toHaveBeenCalled()
  fireEvent.click(within(view.container.querySelector<HTMLElement>('.au-pick-popup')!).getByText('Beta'))
  expect(changed.mock.calls).toEqual([[kind === 'tree' ? 'b' : ['group', 'b']]])
  expect(field.getAttribute('aria-expanded')).toBe('false')
})

it('does not activate the first field when a later attribute picker changes', () => {
  const view = render(
    <label>
      Filter
      <AttributeSelect fields={[{ value: 'letter', label: 'Letter', options }]} />
    </label>,
  )
  const fields = view.container.querySelectorAll('select')
  fireEvent.click(fields[2])
  fireEvent.click(within(view.container.querySelector<HTMLElement>('.au-pick-popup')!).getByText('Beta'))
  expect(Array.from(fields, (field) => field.getAttribute('aria-expanded'))).toEqual([
    'false',
    'false',
    'true',
  ])
})

it('preserves default behavior for nested interactive content and independent labels', () => {
  const view = render(
    <label>
      Letters
      <Select options={options} optionRender={(item) => <a href="#help">{item.label}</a>} />
    </label>,
  )
  fireEvent.click(view.container.querySelector('select')!)
  expect(fireEvent.click(view.getByRole('link', { name: 'Alpha' }))).toBe(true)
  view.rerender(
    <>
      <label htmlFor="outside">Letters</label>
      <Select id="outside" options={options} />
    </>,
  )
  fireEvent.click(view.getByText('Letters'))
  const list = within(view.container.querySelector<HTMLElement>('.au-pick-popup')!)
  expect(fireEvent.click(list.getByText('Beta'))).toBe(true)
})
