import * as React from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { render, cleanup, fireEvent, act } from '@testing-library/react'
import {
  DateRangePicker,
  Transfer,
  Form,
  Field,
  Checkbox,
  RadioGroup,
  Rate,
  Input,
  InputNumber,
  SearchInput,
  Select,
  Switch,
  PasswordInput,
  MultiSelect,
  Slider,
  Upload,
  OtpInput,
  AutoComplete,
  TreeSelect,
  TextArea,
  TimePicker,
  ColorPicker,
} from '../../packages/ui/src/forms'
import { Button } from '../../packages/ui/src/base'
import { ThemeProvider } from '../../packages/ui/src/provider'
afterEach(cleanup)
const options = [
  { label: 'Hill', value: 'hill' },
  { label: 'Ocean', value: 'sea' },
  { label: 'Snow', value: 'snow', disabled: true },
]
function change(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } })
}
function click(input: HTMLElement) {
  fireEvent.click(input)
}
async function reset(form: HTMLFormElement) {
  await act(async () => {
    form.reset()
    await Promise.resolve()
  })
}

it.each(['value', 'defaultValue'] as const)(
  'blocks native submission for disabled radio %s and restores it when re-enabled',
  async (prop) => {
    const finish = vi.fn()
    const fixture = (blocked: boolean) => (
      <Form aria-label="Trip" onFinish={finish}>
        <RadioGroup
          name="place"
          required
          {...{ [prop]: 'sea' }}
          options={options.map((item) => (item.value === 'sea' ? { ...item, disabled: blocked } : item))}
        />
        <Button type="submit">Send</Button>
      </Form>
    )
    const view = render(fixture(false))
    const form = view.getByRole('form') as HTMLFormElement
    expect(new FormData(form).get('place')).toBe('sea')
    view.rerender(fixture(true))
    await reset(form)
    expect(form.checkValidity()).toBe(false)
    click(view.getByText('Send'))
    expect(finish).not.toHaveBeenCalled()
    view.rerender(fixture(false))
    click(view.getByText('Send'))
    expect(finish.mock.calls[0][0].get('place')).toBe('sea')
  },
)

it('submits range endpoints in order, repeated selected values and only the chosen submitter', () => {
  const submit = vi.fn<(form: FormData) => void>()
  const view = render(
    <ThemeProvider locale="en-US">
      <Form onFinish={submit}>
        <Field label="Travel dates" required>
          <DateRangePicker name={['start', 'finish']} min="2026-01-01" max="2026-12-31" />
        </Field>
        <DateRangePicker
          aria-label="Vacation"
          name="holiday"
          defaultValue={['2026-05-01', '2026-05-03']}
        />
        <Transfer name="routes" options={options} defaultValue={['hill', 'sea', 'snow']} />
        <Transfer disabled name="oldRoutes" options={options} defaultValue={['sea']} />
        <Button type="submit" name="action" value="draft">
          Draft
        </Button>
        <Button type="submit" name="action" value="publish">
          Publish
        </Button>
      </Form>
    </ThemeProvider>,
  )
  const group = view.getByRole('group', { name: 'Travel dates' })
  const [start, end] = group.querySelectorAll('input')
  expect(start.required && end.required).toBe(true)
  click(view.getByText('Publish'))
  expect(submit).not.toHaveBeenCalled()
  change(start, '2026-02-03')
  expect(end.min).toBe('2026-02-03')
  change(end, '2026-01-25')
  expect(end.checkValidity()).toBe(false)
  change(end, '2026-02-04')
  expect(start.max).toBe('2026-02-04')
  click(view.getByText('Publish'))
  expect(submit).toHaveBeenCalledTimes(1)
  const data = submit.mock.calls[0][0]
  expect(Array.from(data)).toEqual([
    ['start', '2026-02-03'],
    ['finish', '2026-02-04'],
    ['holiday', '2026-05-01'],
    ['holiday', '2026-05-03'],
    ['routes', 'hill'],
    ['routes', 'sea'],
    ['action', 'publish'],
  ])
})
it('respects cancelled submissions and keeps existing error description references', () => {
  const finish = vi.fn()
  const view = render(
    <Form onFinish={finish} onSubmit={(e) => e.preventDefault()}>
      <small id="suffix">Include country code</small>
      <Field label="Phone" error="Try again">
        <Input id="phone" aria-describedby="suffix" defaultValue="123" />
      </Field>
      <Button type="submit">Continue</Button>
    </Form>,
  )
  const input = view.getByRole('textbox', { name: 'Phone' })
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(input.getAttribute('aria-describedby')?.split(' ')).toEqual([
    'suffix',
    view.getByRole('alert').id,
  ])
  click(view.getByText('Continue'))
  expect(finish).not.toHaveBeenCalled()
})
it('keeps native switch, numeric, range and checkbox inputs resettable without emitting changes', async () => {
  const num = vi.fn(),
    sw = vi.fn(),
    check = React.createRef<HTMLInputElement>()
  const view = render(
    <Form aria-label="Tools">
      <InputNumber name="stock" aria-label="Stock" defaultValue={5} onChange={num} step={0.5} />
      <Slider name="scale" aria-label="Scale" defaultValue={40} />
      <Switch name="live" value="yes" defaultChecked onChange={sw}>
        Live
      </Switch>
      <Checkbox name="go" value="ok" defaultChecked ref={check}>
        Go
      </Checkbox>
    </Form>,
  )
  const form = view.getByRole('form') as HTMLFormElement
  change(view.getByLabelText('Stock'), '0')
  change(view.getByLabelText('Stock'), '-1.5')
  change(view.getByLabelText('Stock'), '')
  expect(num.mock.calls).toEqual([[0], [-1.5], [null]])
  change(view.getByLabelText('Scale'), '94')
  click(view.getByRole('switch'))
  click(check.current!)
  expect(Array.from(new FormData(form))).toEqual([
    ['stock', ''],
    ['scale', '94'],
  ])
  await reset(form)
  expect(Array.from(new FormData(form))).toEqual([
    ['stock', '5'],
    ['scale', '40'],
    ['live', 'yes'],
    ['go', 'ok'],
  ])
  expect(sw.mock.calls).toEqual([[false]])
  expect(num).toHaveBeenCalledTimes(3)
})
it('keeps controlled checkbox, switch, number and OTP props authoritative', () => {
  const sw = vi.fn(),
    num = vi.fn(),
    check = vi.fn(),
    otp = vi.fn()
  const view = render(
    <>
      <Switch checked={false} onChange={sw}>
        Live
      </Switch>
      <Checkbox checked={false} indeterminate invalid onChange={check}>
        Select all
      </Checkbox>
      <InputNumber aria-label="Count" value={10} onChange={num} />
      <OtpInput value="" length={4} onComplete={otp} />
    </>,
  )
  const all = view.getByRole('checkbox') as HTMLInputElement
  click(all)
  expect(all.checked).toBe(false)
  expect(all.indeterminate).toBe(true)
  expect(all.getAttribute('aria-checked')).toBe('mixed')
  expect(all.getAttribute('aria-invalid')).toBe('true')
  const live = view.getByRole('switch') as HTMLInputElement
  click(live)
  expect(live.checked).toBe(false)
  expect(sw).toHaveBeenCalledWith(true)
  const count = view.getByLabelText('Count') as HTMLInputElement
  change(count, '42')
  expect(num).toHaveBeenCalledWith(42)
  expect(count.value).toBe('10')
  const code = view.getByLabelText('验证码') as HTMLInputElement
  change(code, '12 3x45')
  expect(code.value).toBe('')
  expect(otp).toHaveBeenCalledWith('1234')
})
it('resets composed inputs and removes stale upload labels after native form reset', async () => {
  const view = render(
    <ThemeProvider locale="en-US">
      <Form aria-label="Trip">
        <DateRangePicker name="date" defaultValue={['2026-04-01', '2026-04-30']} />
        <RadioGroup name="route" options={options} defaultValue="hill" />
        <Rate name="stars" defaultValue={3} />
        <OtpInput name="code" defaultValue="12" length={4} />
        <PasswordInput name="password" aria-label="Password" />
        <Upload />
      </Form>
    </ThemeProvider>,
  )
  const form = view.getByRole('form') as HTMLFormElement
  change(view.getByLabelText('Start date'), '2026-04-12')
  click(view.getByRole('radio', { name: 'Ocean' }))
  click(view.getByRole('radio', { name: '5' }))
  change(view.getByLabelText('Verification code'), '1 2-34')
  click(view.getByLabelText('Show password'))
  expect((view.getByLabelText('Password') as HTMLInputElement).type).toBe('text')
  fireEvent.change(form.querySelector('input[type=file]')!, {
    target: { files: [new File(['ok'], 'test.png')] },
  })
  expect(view.getByText('test.png')).toBeTruthy()
  await reset(form)
  expect(view.queryByText('test.png')).toBeNull()
  expect((view.getByLabelText('Password') as HTMLInputElement).type).toBe('password')
  expect(Array.from(new FormData(form))).toEqual([
    ['date', '2026-04-01'],
    ['date', '2026-04-30'],
    ['route', 'hill'],
    ['stars', '3'],
    ['code', '12'],
    ['password', ''],
  ])
})
it('preserves user choices on a cancelled reset and resets externally associated fields', async () => {
  const fixture = (cancel: boolean) => (
    <ThemeProvider locale="en-US">
      <Form id="saved" aria-label="Saved" onReset={cancel ? (e) => e.preventDefault() : undefined} />
      <Field label="Locations" required>
        <Transfer options={options} name="locations" form="saved" />
      </Field>
    </ThemeProvider>
  )
  const view = render(fixture(true))
  const available = view.getByLabelText('Available') as HTMLSelectElement
  const form = view.getByRole('form') as HTMLFormElement
  expect(form.checkValidity()).toBe(false)
  change(available, 'sea')
  click(view.getByLabelText('Add selected'))
  expect(form.checkValidity()).toBe(true)
  expect(new FormData(form).getAll('locations')).toEqual(['sea'])
  await reset(form)
  expect(new FormData(form).getAll('locations')).toEqual(['sea'])
  view.rerender(fixture(false))
  await reset(form)
  expect(new FormData(form).getAll('locations')).toEqual([])
  expect(form.checkValidity()).toBe(false)
})
it('does not submit during IME composition or after preventDefault', () => {
  const submit = vi.fn(),
    search = vi.fn()
  const view = render(
    <Form onFinish={submit}>
      <SearchInput
        onSearch={search}
        onKeyDown={(e) => {
          if (e.shiftKey) e.preventDefault()
        }}
      />
    </Form>,
  )
  const input = view.getByRole('searchbox')
  change(input, '岩')
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
  fireEvent.keyDown(input, { key: 'Enter', isComposing: false, keyCode: 229 })
  fireEvent.keyDown(input, { key: 'Enter', shiftKey: true })
  expect(search).not.toHaveBeenCalled()
  fireEvent.keyDown(input, { key: 'Enter' })
  click(view.getByRole('button', { name: '搜索' }))
  expect(search.mock.calls).toEqual([['岩'], ['岩']])
  expect(submit).not.toHaveBeenCalled()
})
it('rejects an oversized batch as a unit and clears the visible file list', () => {
  const reject = vi.fn(),
    update = vi.fn()
  const view = render(<Upload multiple maxSize={3} onReject={reject} onChange={update} />)
  const input = view.container.querySelector('input[type=file]')!
  const ok = new File(['abc'], 'a.txt'),
    large = new File(['abcd'], 'b.txt')
  fireEvent.change(input, { target: { files: [ok] } })
  expect(update).toHaveBeenCalledWith([ok])
  fireEvent.change(input, { target: { files: [ok, large] } })
  expect(update).toHaveBeenLastCalledWith([])
  expect(reject.mock.calls).toEqual([[large]])
  expect(view.queryByText('a.txt')).toBeNull()
  const alert = () => view.queryByRole('alert')?.textContent
  expect(alert()).toBe('b.txt 超过 3 B，这次选的 2 个文件都没有选上，请重新选择。之前选的也已清空。')
  expect(view.getByRole('button', { name: '选择文件' }).getAttribute('aria-describedby')).toBe(
    view.getByRole('alert').id,
  )
  // Choosing the same file again is a new message for a screen reader.
  const first = view.getByRole('alert')
  fireEvent.change(input, { target: { files: [large] } })
  expect(alert()).toBe('b.txt 超过 3 B，没有选上，请换一个文件。')
  expect(view.getByRole('alert')).not.toBe(first)
  fireEvent.change(input, { target: { files: [ok] } })
  expect(alert()).toBeUndefined()
  expect(view.getByText('a.txt')).toBeTruthy()
})
it.each([
  [5_000_000, '5 MB'],
  [5 * 1024 * 1024, '5 MB'],
  [1_500_000, '1.5 MB'],
  [800, '800 B'],
])('accepts a file of exactly %i bytes and names the limit as %s one byte later', (limit, text) => {
  const update = vi.fn()
  const sized = (name: string, size: number) =>
    Object.defineProperty(new File([''], name), 'size', { value: size })
  const view = render(
    <ThemeProvider locale="en-US">
      <Upload multiple maxSize={limit} onChange={update} />
    </ThemeProvider>,
  )
  const input = view.container.querySelector('input[type=file]')!
  const fits = sized('fits.png', limit)
  fireEvent.change(input, { target: { files: [fits] } })
  expect(update).toHaveBeenLastCalledWith([fits])
  const files = ['a', 'b', 'c', 'd', 'e'].map((name) => sized(name + '.png', limit + 1))
  fireEvent.change(input, { target: { files } })
  expect(view.getByRole('alert').textContent).toBe(
    `a.png, b.png, c.png and 2 more are over ${text}. None of the 5 files were added. Choose again. The earlier selection was cleared.`,
  )
})
it('submits named native fields and prevents picking disabled branches', () => {
  const view = render(
    <Form aria-label="Trip">
      <Select name="single" options={options} defaultValue="sea" />
      <MultiSelect name="many" options={options} defaultValue={['hill', 'sea']} />
      <TreeSelect
        name="tree"
        options={[
          {
            label: 'East',
            value: 'e',
            disabled: true,
            children: [{ label: 'Lake', value: 'lake' }],
          },
          { label: 'West', value: 'w' },
        ]}
      />
      <AutoComplete name="place" aria-label="Place" defaultValue="Island" options={['Island', 'Sea']} />
      <TextArea name="notes" defaultValue="Maps" />
      <TimePicker name="hour" defaultValue="12:30" />
      <ColorPicker name="ink" defaultValue="#223344" />
    </Form>,
  )
  expect((view.getByText('East / Lake') as HTMLOptionElement).disabled).toBe(true)
  const list = view.getByLabelText('Place').getAttribute('list')
  expect(document.getElementById(list!)?.querySelectorAll('option').length).toBe(2)
  expect(Array.from(new FormData(view.getByRole('form') as HTMLFormElement))).toEqual([
    ['single', 'sea'],
    ['many', 'hill'],
    ['many', 'sea'],
    ['tree', 'w'],
    ['place', 'Island'],
    ['notes', 'Maps'],
    ['hour', '12:30'],
    ['ink', '#223344'],
  ])
})

it('retains a parent-controlled value after a native reset even when props changed since mount', async () => {
  const fixture = (updated: boolean) => (
    <Form aria-label="Controlled">
      <Switch name="on" checked={updated}>
        Live
      </Switch>
      <Checkbox name="check" checked={updated}>
        Choice
      </Checkbox>
      <Select name="single" value={updated ? 'sea' : 'hill'} options={options} />
      <MultiSelect name="many" value={updated ? ['sea'] : ['hill']} options={options} />
      <RadioGroup name="radio" value={updated ? 'sea' : 'hill'} options={options} />
      <Rate name="rating" value={updated ? 5 : 2} />
      <DateRangePicker
        name="range"
        value={updated ? ['2026-04-12', '2026-04-13'] : ['2026-03-01', '2026-03-02']}
      />
      <InputNumber name="amount" value={updated ? 10 : 5} />
    </Form>
  )
  const v = render(fixture(false))
  v.rerender(fixture(true))
  const form = v.getByRole('form') as HTMLFormElement
  const expected = Array.from(new FormData(form))
  await reset(form)
  expect(Array.from(new FormData(form))).toEqual(expected)
})

it('keeps DOM refs live and detaches form listeners once compound fields leave the form', () => {
  const view = render(<Form aria-label="Reset controls" />)
  const form = view.getByRole('form')
  const add = vi.spyOn(form, 'addEventListener')
  const remove = vi.spyOn(form, 'removeEventListener')
  const checkbox = React.createRef<HTMLInputElement>(),
    select = React.createRef<HTMLSelectElement>()
  view.rerender(
    <Form aria-label="Reset controls">
      <Checkbox ref={checkbox} indeterminate>
        All
      </Checkbox>
      <Select ref={select} options={options} />
      <DateRangePicker />
      <PasswordInput />
      <OtpInput />
    </Form>,
  )
  expect(checkbox.current?.indeterminate).toBe(true)
  expect(select.current?.value).toBe('hill')
  const subscriptions = add.mock.calls.filter(([event]) => event === 'reset').map(([, fn]) => fn)
  expect(subscriptions.length).toBeGreaterThan(0)
  view.rerender(<Form aria-label="Reset controls" />)
  expect(checkbox.current).toBeNull()
  expect(select.current).toBeNull()
  const removals = remove.mock.calls.filter(([event]) => event === 'reset').map(([, fn]) => fn)
  expect(new Set(removals)).toEqual(new Set(subscriptions))
  add.mockRestore()
  remove.mockRestore()
})

it.each([
  ['Select', Select],
  ['TreeSelect', TreeSelect],
] as const)(
  '%s never submits an unintended replacement when the controlled choice disappears',
  async (_, Component) => {
    const onChange = vi.fn(),
      finish = vi.fn()
    const old = { label: 'Original account', value: 'old' },
      replacement = { label: 'New account', value: 'another' }
    const fixture = (available: boolean, value = 'old') => (
      <ThemeProvider locale="en-US">
        <Form aria-label="Account form" onFinish={finish}>
          <Component
            name="account"
            required
            aria-label="Account"
            value={value}
            options={available ? [old, replacement] : [replacement]}
            onChange={onChange}
          />
          <Button type="submit">Send</Button>
        </Form>
      </ThemeProvider>
    )
    const v = render(fixture(true))
    const form = v.getByRole('form') as HTMLFormElement
    const input = v.getByRole('combobox') as HTMLSelectElement
    expect(input.value).toBe('old')
    v.rerender(fixture(false))
    expect(input.value).toBe('')
    expect(input.validity.valueMissing).toBe(true)
    expect(new FormData(form).get('account')).toBe('')
    click(v.getByText('Send'))
    expect(finish).not.toHaveBeenCalled()
    await reset(form)
    expect(input.value).toBe('')
    expect(onChange).not.toHaveBeenCalled()
    v.rerender(fixture(true))
    expect(input.value).toBe('old')
    expect(form.checkValidity()).toBe(true)
    v.rerender(fixture(false))
    change(input, 'another')
    expect(onChange).toHaveBeenCalledWith('another')
    expect(input.value).toBe('')
    v.rerender(fixture(false, 'another'))
    click(v.getByText('Send'))
    expect(finish.mock.calls[0][0].get('account')).toBe('another')
  },
)

it('shows the supplied empty prompt when the controlled tree option becomes disabled', () => {
  const fixture = (blocked: boolean) => (
    <TreeSelect
      aria-label="Site"
      placeholder="Choose a site"
      value="lake"
      required
      options={[
        {
          value: 'north',
          label: 'North',
          disabled: blocked,
          children: [{ value: 'lake', label: 'Lake' }],
        },
        { value: 'south', label: 'South' },
      ]}
    />
  )
  const v = render(fixture(false))
  const input = v.getByRole('combobox') as HTMLSelectElement
  expect(input.value).toBe('lake')
  v.rerender(fixture(true))
  expect(input.selectedOptions[0].textContent).toBe('Choose a site')
  expect(input.validity.valueMissing).toBe(true)
})
