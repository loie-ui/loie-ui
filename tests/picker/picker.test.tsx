import { afterEach, it, expect, vi } from 'vitest'
import { act, cleanup, render, fireEvent, screen, within } from '@testing-library/react'
import { Select, TreeSelect, MultiSelect, Cascader, AttributeSelect } from '@loie-ui/react'
afterEach(cleanup)
const regions = [
  { value: 'east', label: 'East', children: [{ value: 'bay', label: 'Bay' }] },
  { value: 'west', label: 'West', children: [{ value: 'hill', label: 'Hill' }] },
]
const pick = (name: string) => fireEvent.click(screen.getByRole('option', { name }))
it('rejects a former leaf as a required path unless changeOnSelect permits branches', () => {
  const changed = vi.fn()
  const fixture = (branch: boolean, allow = false) => (
    <form>
      <Cascader
        name="region"
        required
        value={['east']}
        options={branch ? regions : [{ value: 'east', label: 'East' }]}
        changeOnSelect={allow}
        onChange={changed}
      />
    </form>
  )
  const view = render(fixture(false))
  const field = view.container.querySelector('select')!
  expect(new FormData(field.form!).get('region')).toBe('["east"]')
  view.rerender(fixture(true))
  expect(field.validity.valueMissing).toBe(true)
  expect(changed).not.toHaveBeenCalled()
  fireEvent.click(field)
  const list = within(view.getByRole('listbox'))
  fireEvent.click(list.getByText('East'))
  fireEvent.click(list.getByText('Bay'))
  expect(changed).toHaveBeenCalledWith(['east', 'bay'])
  view.rerender(fixture(true, true))
  expect(field.validity.valid).toBe(true)
  expect(new FormData(field.form!).get('region')).toBe('["east"]')
})

it.each(['pointer', 'keyboard'])('keeps selected children reachable at maxCount with %s', (input) => {
  const changed = vi.fn()
  const view = render(
    <TreeSelect
      mode="multiple"
      maxCount={2}
      defaultValue={['bay', 'hill']}
      options={[
        ...regions,
        {
          value: 'off',
          label: 'Off',
          disabled: true,
          children: [{ value: 'blocked', label: 'Blocked' }],
        },
      ]}
      onChange={changed}
    />,
  )
  const field = view.container.querySelector('select')!
  fireEvent.click(field)
  const list = within(view.container.querySelector<HTMLElement>('.au-pick-popup [role=listbox]')!)
  fireEvent.click(list.getByText('Off'))
  expect(list.queryByText('Blocked')).toBeNull()
  expect(list.queryByText('Hill')).toBeNull()
  const key = (key: string) => fireEvent.keyDown(field, { key })
  if (input === 'pointer')
    fireEvent.click(list.getByText('West').parentElement!.querySelector('.au-pick-expander')!)
  else {
    key('End')
    key('ArrowRight')
  }
  expect(list.getByText('Hill')).toBeTruthy()
  expect(changed).not.toHaveBeenCalled()
  if (input === 'pointer') fireEvent.click(list.getByText('Hill'))
  else {
    key('ArrowRight')
    key('Enter')
  }
  expect(changed.mock.calls).toEqual([[['bay']]])
})

it('filters stale attributes from submission but retains valid descendants', () => {
  const view = render(
    <form>
      <AttributeSelect
        name="where"
        fields={[{ value: 'place', label: 'Place', options: regions }]}
        defaultValue={{ field: 'place', operator: 'is', values: ['bay', 'gone'] }}
      />
    </form>,
  )
  const read = () => JSON.parse(String(new FormData(view.container.querySelector('form')!).get('where')))
  expect(read().values).toEqual(['bay'])
  view.rerender(
    <form>
      <AttributeSelect name="where" fields={[{ value: 'place', label: 'Place', options: [] }]} />
    </form>,
  )
  expect(read().values).toEqual([])
})
it('does not hang on duplicate keys, and expands with the empty search field focused', () => {
  const cb = vi.fn()
  render(
    <TreeSelect
      showSearch
      onChange={cb}
      placeholder="Choose"
      options={[
        {
          ...regions[0],
          children: [
            { value: 'east', label: 'Bad duplicate' },
            { value: 'bay', label: 'Bay' },
          ],
        },
      ]}
    />,
  )
  fireEvent.click(screen.getByRole('combobox'))
  const search = screen.getByRole('combobox', { name: '搜索选项' })
  fireEvent.keyDown(search, { key: 'ArrowRight' })
  expect(within(screen.getByRole('listbox')).getByText('Bay')).toBeTruthy()
  fireEvent.keyDown(search, { key: 'ArrowRight' })
  fireEvent.keyDown(search, { key: 'Enter' })
  expect(cb).toHaveBeenCalledWith('bay')
})
it('holds the incomplete path until a cascade leaf is committed', () => {
  const change = vi.fn()
  render(<Cascader options={regions} onChange={change} />)
  fireEvent.click(screen.getByRole('combobox'))
  const panel = within(screen.getByRole('listbox'))
  fireEvent.click(panel.getByText('East'))
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(panel.getByText('West'))
  expect(panel.queryByText('Bay')).toBeNull()
  fireEvent.click(panel.getByText('Hill'))
  expect(change).toHaveBeenCalledWith(['west', 'hill'])
})
it('limits multi-selection and clearing remains a single action', () => {
  const cb = vi.fn()
  const { container } = render(
    <MultiSelect
      maxCount={1}
      allowClear
      options={[
        { label: 'A', value: 'a' },
        { label: 'B', value: 'b' },
      ]}
      onChange={cb}
    />,
  )
  fireEvent.click(container.querySelector('select')!)
  const list = within(container.querySelector('.au-pick-popup')!)
  fireEvent.click(list.getByText('A'))
  fireEvent.click(list.getByText('B'))
  expect(cb.mock.calls).toEqual([[['a']]])
  fireEvent.click(screen.getByRole('button', { name: '清除选择' }))
  expect(cb).toHaveBeenLastCalledWith([])
})
it('does not announce a nonexistent option when loading', () => {
  render(<Select showSearch loading defaultOpen options={regions} />)
  expect(document.querySelectorAll('[aria-activedescendant]')).toHaveLength(0)
})

it.each([Select, TreeSelect, MultiSelect])(
  'rejects native multi-select batches beyond maxCount',
  (Target) => {
    const changed = vi.fn()
    const { container } = render(
      <form>
        <Target
          name="target"
          mode="multiple"
          maxCount={1}
          defaultValue={['b']}
          options={[
            { label: 'One', value: 'a' },
            { label: 'Two', value: 'b' },
            { label: 'Three', value: 'c' },
          ]}
          onChange={changed}
        />
      </form>,
    )
    const field = container.querySelector('select')!
    for (const option of field.options) option.selected = true
    fireEvent.change(field)
    expect(changed).not.toHaveBeenCalled()
    expect(new FormData(field.form!).getAll('target')).toEqual(['b'])
    field.options[1].selected = false
    fireEvent.change(field)
    expect(changed).toHaveBeenCalledWith([])
  },
)

it('closes a popup when the surrounding fieldset becomes disabled and leaves the original selection intact', async () => {
  const changed = vi.fn()
  const show = (disabled: boolean) => (
    <fieldset disabled={disabled}>
      <Select options={regions} onChange={changed} />
    </fieldset>
  )
  const view = render(show(false))
  const control = view.container.querySelector('select')!
  fireEvent.click(control)
  const west = () => within(screen.getByRole('listbox')).getByRole('option', { name: 'West' })
  const option = west()
  view.rerender(show(true))
  // A click already in flight must not pass the disabled check.
  fireEvent.click(option)
  expect(changed).not.toHaveBeenCalled()
  // Deliver the fieldset MutationObserver before checking the closed popup.
  await act(async () => {
    await Promise.resolve()
  })
  expect(control.getAttribute('aria-expanded')).toBe('false')
  view.rerender(show(false))
  expect(control.value).toBe('east')
  fireEvent.click(control)
  fireEvent.click(west())
  expect(changed).toHaveBeenCalledWith('west')
})

it('keeps a missing value separate from a real empty-value option at the end of the list', () => {
  const options = [
    { value: 'one', label: 'One' },
    { value: '', label: 'All' },
  ]
  const view = render(<Select options={options} required value="removed" placeholder="Select one" />)
  const field = view.container.querySelector('select')!
  expect(field.selectedOptions[0].text).toBe('Select one')
  expect(field.validity.valueMissing).toBe(true)
  view.rerender(<Select options={options} required value="" placeholder="Select one" />)
  expect(field.selectedOptions[0].text).toBe('All')
})
it('windows large plain lists and ignores Enter during IME composition', () => {
  const cb = vi.fn()
  const { container } = render(
    <Select
      placeholder="Select"
      showSearch
      options={Array.from({ length: 10000 }, (_, i) => ({ value: String(i), label: 'Item ' + i }))}
      onChange={cb}
    />,
  )
  fireEvent.click(container.querySelector('select')!)
  expect(container.querySelectorAll('[role=option]').length).toBeLessThan(30)
  const search = screen.getByRole('combobox', { name: '搜索选项' })
  fireEvent.change(search, { target: { value: 'Item 9988' } })
  fireEvent.keyDown(search, { key: 'Enter', keyCode: 229 })
  expect(cb).not.toHaveBeenCalled()
  pick('Item 9988')
  expect(cb).toHaveBeenCalledWith('9988')
})
