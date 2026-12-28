import { createRef, useState } from 'react'
import { cleanup, act, fireEvent, render, within } from '@testing-library/react'
import { it, afterEach, expect, vi } from 'vitest'
import { Radio, CheckboxGroup, ChoiceGroup, ShowChoices } from '../../packages/ui/src/choices'
import { ThemeProvider } from '../../packages/ui/src/provider'

afterEach(cleanup)
const options = [
  { value: 'a', label: 'Map' },
  { value: 'b', label: 'List' },
  { value: 'c', label: 'Gallery' },
  { value: 'x', label: 'Hidden', disabled: true },
]
const input = (el: HTMLElement) => el as HTMLInputElement
const form = (el: HTMLElement) => el.querySelector('form')!
async function reset(el: HTMLElement) {
  await act(async () => form(el).reset())
}

it('keeps a non-repeatable answer locked across reset and does not steal focus from later edits', async () => {
  let accept!: () => void
  const submit = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        accept = resolve
      }),
  )
  const confirmed = vi.fn()
  const show = (submitted: boolean, disabled = false) => (
    <form>
      <ShowChoices
        question="Choice"
        name="answer"
        options={options}
        submitted={submitted}
        disabled={disabled}
        allowReselect={false}
        onSubmit={submit}
        onSubmittedChange={confirmed}
      />
      <textarea aria-label="Next" />
    </form>
  )
  const view = render(show(false))
  fireEvent.click(view.getByRole('button', { name: 'Map' }))
  view.rerender(show(false, true))
  await reset(view.container)
  view.rerender(show(false))
  const next = view.getByRole('button', { name: 'List' }) as HTMLButtonElement
  expect(next.disabled).toBe(true)
  fireEvent.click(next)
  expect(submit).toHaveBeenCalledOnce()
  await act(async () => accept())
  expect(confirmed).toHaveBeenCalledWith(true)
  await reset(view.container)
  expect(next.disabled).toBe(true)
  expect(new FormData(form(view.container)).get('answer')).toBe('a')
  const draft = view.getByRole('textbox')
  draft.focus()
  view.rerender(show(true))
  expect(view.getByRole('status').textContent).toContain('Map')
  expect(document.activeElement).toBe(draft)
  view.rerender(show(false))
  expect(view.getByRole('button', { name: 'List' }).hasAttribute('disabled')).toBe(false)
})

it('validates a required multi-answer with free text only and rejects option-ID collisions', () => {
  const send = vi.fn((e: React.FormEvent) => e.preventDefault())
  const show = (freeOnly: boolean) => (
    <form onSubmit={send}>
      <ShowChoices
        name="answer"
        question="Choice"
        multiple
        allowOther
        required
        options={freeOnly ? [] : options}
      />
      <button type="submit">Submit form</button>
    </form>
  )
  const view = render(show(true))
  const submit = () => fireEvent.click(view.getByText('Submit form'))
  const type = (value: string) => fireEvent.change(view.getByRole('textbox'), { target: { value } })
  submit()
  expect(send).not.toHaveBeenCalled()
  type('Free')
  submit()
  expect(send).toHaveBeenCalledOnce()
  view.rerender(show(false))
  fireEvent.click(view.getByLabelText('Map'))
  type('b')
  submit()
  expect(send).toHaveBeenCalledOnce()
  type('Blue sky')
  submit()
  expect(send).toHaveBeenCalledTimes(2)
  expect(new FormData(form(view.container)).getAll('answer')).toEqual(['a', 'Blue sky'])
})

it('preserves the native name, radio keyboard group and ref through controlled resets', async () => {
  const ref = createRef<HTMLInputElement>()
  const tree = (active: boolean) => (
    <ThemeProvider size="large">
      <form>
        <Radio name="view" checked={active} ref={ref} value="a" readOnly>
          Map
        </Radio>
        <Radio name="view" checked={!active} value="b" readOnly>
          List
        </Radio>
      </form>
    </ThemeProvider>
  )
  const v = render(tree(true))
  expect(ref.current?.parentElement?.dataset.size).toBe('large')
  expect(ref.current?.checked).toBe(true)
  v.rerender(tree(false))
  await reset(v.container)
  expect(new FormData(form(v.container)).get('view')).toBe('b')
  expect(ref.current?.checked).toBe(false)
  v.unmount()
  expect(ref.current).toBeNull()
})
it('supports select all, mixed states, required validity and disabled items', async () => {
  const v = render(
    <form>
      <CheckboxGroup required showSelectAll label="Views" name="view" options={options} />
    </form>,
  )
  const all = input(v.getByLabelText('全选')),
    map = v.getByLabelText('Map')
  expect(form(v.container).checkValidity()).toBe(false)
  fireEvent.click(map)
  expect(all.indeterminate).toBe(true)
  expect(form(v.container).checkValidity()).toBe(true)
  fireEvent.click(all)
  expect(all.checked).toBe(true)
  expect(all.indeterminate).toBe(false)
  expect(new FormData(form(v.container)).getAll('view')).toEqual(['a', 'b', 'c'])
  expect(input(v.getByLabelText('Hidden')).checked).toBe(false)
  fireEvent.click(all)
  expect(new FormData(form(v.container)).getAll('view')).toEqual([])
})
it('enforces limits and resets to default only on successful native reset', async () => {
  const v = render(
    <form>
      <CheckboxGroup name="view" showSelectAll defaultValue={['b']} max={2} options={options} />
    </form>,
  )
  const f = form(v.container)
  fireEvent.click(v.getByLabelText('选至上限'))
  expect(input(v.getByLabelText('Gallery')).disabled).toBe(true)
  expect(new FormData(f).getAll('view')).toEqual(['a', 'b'])
  f.addEventListener('reset', (event) => event.preventDefault(), { once: true })
  await reset(v.container)
  expect(new FormData(f).getAll('view')).toEqual(['a', 'b'])
  await reset(v.container)
  expect(new FormData(f).getAll('view')).toEqual(['b'])
  expect(input(v.getByLabelText('Gallery')).disabled).toBe(false)
})
it('renders semantic single and multiple cards and respects an external form owner', async () => {
  const changed = vi.fn()
  const v = render(
    <>
      <form id="external" />
      <ChoiceGroup
        name="v"
        options={options}
        form="external"
        label="Display"
        defaultValue={['a']}
        onChange={changed}
      />
    </>,
  )
  const radios = v.getAllByRole('radio')
  expect(radios).toHaveLength(4)
  fireEvent.click(radios[1])
  expect(changed.mock.calls).toEqual([[['b']]])
  expect(new FormData(form(v.container)).get('v')).toBe('b')
  await reset(v.container)
  expect(new FormData(form(v.container)).get('v')).toBe('a')
  v.rerender(<ChoiceGroup multiple options={options} value={['a']} onChange={changed} />)
  fireEvent.click(v.getByRole('checkbox', { name: 'List' }))
  expect(changed).toHaveBeenLastCalledWith(['a', 'b'])
  expect(input(v.getByLabelText('List')).checked).toBe(false)
})
it('answers once, preserves a localized answer and resets without emitting a second choice', async () => {
  const submit = vi.fn()
  const v = render(
    <form>
      <ShowChoices question="Where?" name="answer" options={options} onSubmit={submit} />
    </form>,
  )
  fireEvent.click(v.getByRole('button', { name: 'Map' }))
  expect(submit.mock.calls).toEqual([[['a']]])
  expect(v.getByRole('status').textContent).toContain('已回答Map')
  expect(v.queryByRole('button')).toBeNull()
  expect(new FormData(form(v.container)).get('answer')).toBe('a')
  await reset(v.container)
  expect(v.queryByRole('status')).toBeNull()
  expect(submit).toHaveBeenCalledTimes(1)
})
it('enforces the multi-select cap including optional free text', () => {
  const submit = vi.fn()
  const v = render(
    <ThemeProvider locale="en-US" size="small">
      <form>
        <ShowChoices
          question="Where?"
          name="answer"
          options={options}
          multiple
          max={2}
          allowOther
          onSubmit={submit}
        />
      </form>
    </ThemeProvider>,
  )
  const field = v.getByRole('textbox')
  expect(v.getByRole('group').getAttribute('data-size')).toBe('small')
  const confirm = v.getByRole('button', { name: 'Confirm selection' })
  expect(confirm.hasAttribute('disabled')).toBe(true)
  fireEvent.click(v.getByLabelText('List'))
  fireEvent.change(field, { target: { value: ' 海边 ' } })
  expect(input(v.getByLabelText('Map')).disabled).toBe(true)
  expect(input(v.getByLabelText('List')).disabled).toBe(false)
  fireEvent.click(confirm)
  expect(submit).toHaveBeenCalledWith(['b', '海边'])
  expect(new FormData(form(v.container)).getAll('answer')).toEqual(['b', '海边'])
  expect(v.getByRole('status').textContent).toContain('List, 海边')
})
it('keeps free input while typing an option-id prefix, handles IME and whitespace', () => {
  const submit = vi.fn()
  const v = render(<ShowChoices question="What?" allowOther options={options} onSubmit={submit} />)
  const field = v.getByRole('textbox')
  fireEvent.change(field, { target: { value: 'a' } })
  expect(input(field).value).toBe('a')
  fireEvent.keyDown(field, { key: 'Enter' })
  expect(submit).not.toHaveBeenCalled()
  fireEvent.change(field, { target: { value: 'apple' } })
  fireEvent.keyDown(field, { key: 'Enter', keyCode: 229 })
  fireEvent.keyDown(field, { key: 'Enter', isComposing: true })
  expect(submit).not.toHaveBeenCalled()
  fireEvent.keyDown(field, { key: 'Enter' })
  expect(submit).toHaveBeenCalledWith(['apple'])
})
it('rejects repeat submissions while pending, lets the user retry a rejection, and ignores late success after reset', async () => {
  let accept = () => {}
  const submit = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          accept = resolve
        }),
    )
  const committed = vi.fn()
  const v = render(
    <form>
      <ShowChoices question="What?" options={options} onSubmit={submit} onSubmittedChange={committed} />
    </form>,
  )
  await act(async () => {
    fireEvent.click(v.getByRole('button', { name: 'Map' }))
  })
  expect(v.getByRole('alert')).toBeTruthy()
  fireEvent.click(v.getByRole('button', { name: 'Map' }))
  const list = v.getByRole('button', { name: 'List' })
  expect(list.hasAttribute('disabled')).toBe(true)
  fireEvent.click(list)
  expect(submit).toHaveBeenCalledTimes(2)
  await reset(v.container)
  await act(async () => accept())
  expect(committed).not.toHaveBeenCalled()
  expect(v.queryByRole('status')).toBeNull()
})
it('lets the parent own submitted state and resolve labels after a locale change', () => {
  const commit = vi.fn()
  const v = render(
    <ShowChoices question="View" options={options} submitted={false} onSubmittedChange={commit} />,
  )
  fireEvent.click(v.getByRole('button', { name: 'List' }))
  expect(commit).toHaveBeenCalledWith(true)
  expect(v.queryByRole('status')).toBeNull()
  v.rerender(
    <ThemeProvider locale="en-US">
      <ShowChoices question="View" options={options} value={['b']} submitted />
    </ThemeProvider>,
  )
  expect(within(v.getByRole('status')).getByText('List')).toBeTruthy()
})

it('blocks the parent form on an unanswered required single question without leaking a validation field', async () => {
  const v = render(
    <form>
      <ShowChoices name="response" question="Where?" required options={options} />
    </form>,
  )
  const f = form(v.container)
  act(() => {
    expect(f.checkValidity()).toBe(false)
  })
  expect(new FormData(f).has('response')).toBe(false)
  expect(document.activeElement).toBe(v.getByRole('button', { name: 'Map' }))
  expect(v.getByRole('alert')).toBeTruthy()
  fireEvent.click(v.getByRole('button', { name: 'Map' }))
  expect(f.checkValidity()).toBe(true)
  expect([...new FormData(f)]).toEqual([['response', 'a']])
  await reset(v.container)
  act(() => {
    expect(f.checkValidity()).toBe(false)
  })
  v.rerender(
    <form>
      <ShowChoices question="Where?" required={false} options={options} />
    </form>,
  )
  expect(f.checkValidity()).toBe(true)
  v.rerender(
    <form>
      <ShowChoices disabled required question="Where?" options={options} />
    </form>,
  )
  expect(f.checkValidity()).toBe(true)
})

it('supports required free answers owned by an external form', () => {
  const v = render(
    <>
      <form id="response" />
      <ShowChoices question="Where?" form="response" allowOther options={options} name="city" required />
    </>,
  )
  const f = form(v.container)
  act(() => {
    expect(f.checkValidity()).toBe(false)
  })
  fireEvent.change(v.getByRole('textbox'), { target: { value: ' New Town ' } })
  expect(f.checkValidity()).toBe(true)
  expect([...new FormData(f)]).toEqual([['city', 'New Town']])
})

it('keeps keyboard navigation and reset local to unnamed radio groups without submitting random names', async () => {
  const v = render(
    <form>
      <ChoiceGroup required label="One" options={options} />
      <ChoiceGroup label="Two" options={options} defaultValue={['b']} />
      <input name="fixed" defaultValue="only" />
    </form>,
  )
  const f = form(v.container)
  expect(f.checkValidity()).toBe(false)
  const [a, b, c, locked, otherA, otherB] = v.getAllByRole('radio').map(input)
  expect([a.tabIndex, b.tabIndex, c.tabIndex, locked.tabIndex]).toEqual([0, -1, -1, -1])
  a.focus()
  fireEvent.keyDown(a, { key: 'ArrowLeft' })
  expect(c.checked).toBe(true)
  expect(document.activeElement).toBe(c)
  expect(f.checkValidity()).toBe(true)
  fireEvent.keyDown(c, { key: 'ArrowRight' })
  expect(a.checked).toBe(true)
  expect(c.checked).toBe(false)
  fireEvent.click(otherA)
  expect(a.checked && otherA.checked).toBe(true)
  expect([...new FormData(f)]).toEqual([['fixed', 'only']])
  await reset(v.container)
  expect(otherB.checked).toBe(true)
  expect(f.checkValidity()).toBe(false)
  expect([...new FormData(f)]).toEqual([['fixed', 'only']])
})

const twice = (button: HTMLElement) =>
  act(() => {
    button.click()
    button.click()
  })
const reply = [{ value: 'today', label: 'Today' }]

type Submit = (values: string[]) => void | boolean | Promise<void | boolean>

it.each<[string, (confirm: () => void, blink: () => void) => ReturnType<Submit>]>([
  ['a plain handler', (confirm) => void setTimeout(confirm, 6000)],
  [
    'a promise that settles first',
    (confirm) => {
      setTimeout(confirm, 6000)
      return Promise.resolve()
    },
  ],
  [
    'a parent that blinks disabled',
    (confirm, blink) => {
      blink()
      setTimeout(confirm, 6000)
    },
  ],
])('takes one answer until the parent records it, with %s', async (_, record) => {
  vi.useFakeTimers()
  try {
    const submit = vi.fn()
    function Parent() {
      const [answer, set] = useState<string[]>([])
      const [off, turn] = useState(false)
      return (
        <ShowChoices
          question="When?"
          options={[...reply, { value: 'later', label: 'Later' }]}
          value={answer}
          submitted={answer.length > 0}
          disabled={off}
          onSubmit={(values) => {
            submit(values)
            return record(
              () => set(values),
              () => {
                turn(true)
                setTimeout(() => turn(false), 130)
              },
            )
          }}
        />
      )
    }
    const v = render(<Parent />)
    const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
    twice(v.getByRole('button', { name: 'Today' }))
    expect(v.getByRole('group').getAttribute('aria-busy')).toBe('true')
    for (const wait of [53, 247, 4716, 900]) {
      await pass(wait)
      for (const name of ['Today', 'Later']) twice(v.getByRole('button', { name }))
    }
    await pass(200)
    expect(v.getByRole('status').textContent).toContain('Today')
    expect(v.getByRole('group').getAttribute('aria-busy')).toBe('false')
    expect(submit.mock.calls).toEqual([[['today']]])
  } finally {
    vi.useRealTimers()
  }
})

it.each<[string, Submit, boolean]>([
  ['returns false', () => false, false],
  ['resolves to false', async () => false, false],
  ['rejects', () => Promise.reject(new Error('offline')), true],
  [
    'throws',
    () => {
      throw new Error('offline')
    },
    true,
  ],
])('keeps the draft and takes another answer when the handler %s', async (_, refuse, alerts) => {
  const submit = vi.fn<Submit>().mockImplementationOnce(refuse)
  const committed = vi.fn()
  const tree = (submitted: boolean) => (
    <ShowChoices
      question="When?"
      options={[]}
      allowOther
      submitted={submitted}
      onSubmit={submit}
      onSubmittedChange={committed}
    />
  )
  const v = render(tree(false))
  const field = () => input(v.getByRole('textbox'))
  fireEvent.change(field(), { target: { value: 'next week' } })
  const send = () => act(async () => v.getByRole('button', { name: '发送' }).click())
  await send()
  expect(field().value).toBe('next week')
  // The handler that returned false shows its own message.
  expect(!!v.queryByRole('alert')).toBe(alerts)
  expect(committed).not.toHaveBeenCalled()
  await send()
  expect(submit.mock.calls).toEqual([[['next week']], [['next week']]])
  expect(committed.mock.calls).toEqual([[true]])
  expect(v.queryByRole('alert')).toBeNull()
  // The next round starts once the parent takes the answer back.
  v.rerender(tree(true))
  v.rerender(tree(false))
  await send()
  expect(submit).toHaveBeenCalledTimes(3)
})

it('offers another answer after a long silence, but only when the reader asks for it', async () => {
  vi.useFakeTimers()
  try {
    let settle = () => {}
    const submit = vi.fn<Submit>().mockImplementationOnce(
      () =>
        new Promise<void>((done) => {
          settle = done
        }),
    )
    const v = render(<ShowChoices question="When?" options={reply} submitted={false} onSubmit={submit} />)
    const choice = () => v.getByRole('button', { name: /Today/ }) as HTMLButtonElement
    const again = () => v.queryByRole('button', { name: '重新选择' })
    const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
    choice().focus()
    twice(choice())
    expect(v.getByText('正在提交…')).toBeTruthy()
    // The request is still on its way. Sending another one would be a mistake.
    await pass(60_000)
    expect(v.getByText('还在等待结果…')).toBeTruthy()
    expect(again()).toBeNull()
    await act(async () => settle())
    await pass(4_900)
    expect(again()).toBeNull()
    await pass(200)
    expect(choice().disabled).toBe(true)
    twice(choice())
    expect(submit).toHaveBeenCalledTimes(1)
    fireEvent.click(again()!)
    expect(document.activeElement).toBe(choice())
    twice(choice())
    expect(submit).toHaveBeenCalledTimes(2)
    expect(again()).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})

it('forgets a pending answer on reset, and waits for nobody in a static preview', async () => {
  let settle = () => {}
  const submit = vi.fn<Submit>().mockImplementationOnce(
    () =>
      new Promise<void>((done) => {
        settle = done
      }),
  )
  const committed = vi.fn()
  const v = render(
    <form>
      <ShowChoices
        question="When?"
        options={reply}
        submitted={false}
        onSubmit={submit}
        onSubmittedChange={committed}
      />
    </form>,
  )
  const choice = () => v.getByRole('button', { name: 'Today' }) as HTMLButtonElement
  twice(choice())
  await reset(v.container)
  expect(choice().disabled).toBe(false)
  await act(async () => settle())
  expect(committed).not.toHaveBeenCalled()
  expect(choice().disabled).toBe(false)
  v.rerender(<ShowChoices question="When?" options={reply} submitted={false} />)
  twice(choice())
  expect(choice().disabled).toBe(false)
})

it('keeps write actions locked until confirmed and only notifies on explicit reselect', async () => {
  vi.useFakeTimers()
  try {
    const onReselect = vi.fn()
    const submit = vi.fn()
    const tree = (allow: boolean) => (
      <ShowChoices
        question="Write"
        options={reply}
        submitted={false}
        onSubmit={submit}
        allowReselect={allow}
        onReselect={onReselect}
      />
    )
    const v = render(tree(false))
    const button = v.getByRole('button', { name: 'Today' }) as HTMLButtonElement
    twice(button)
    await act(() => vi.advanceTimersByTimeAsync(9100))
    expect(v.queryByRole('button', { name: '重新选择' })).toBeNull()
    expect(button.disabled).toBe(true)
    expect(onReselect).not.toHaveBeenCalled()
    v.rerender(tree(true))
    twice(v.getByRole('button', { name: '重新选择' }))
    expect(onReselect).toHaveBeenCalledOnce()
    expect(button.disabled).toBe(false)
    expect(submit).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
  }
})

it('treats a host retry as pending without ever confirming it on the host’s behalf', async () => {
  const submit = vi.fn(async () => false)
  const reset = vi.fn()
  const display = (busy: boolean) => (
    <form>
      <ShowChoices
        question="Send this?"
        options={options}
        value={['b']}
        submitted={false}
        busy={busy}
        onReselect={reset}
        onSubmit={submit}
      />
    </form>
  )
  const ui = render(display(true))
  const card = ui.getByRole('group')
  expect(card.getAttribute('aria-busy')).toBe('true')
  expect(ui.getByText('正在提交…')).toBeTruthy()
  expect(ui.getByRole('button', { name: 'List' }).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(ui.getByRole('button', { name: 'Map' }))
  await act(async () => card.closest('form')!.reset())
  expect(submit).not.toHaveBeenCalled()
  expect(reset).not.toHaveBeenCalled()
  ui.rerender(display(false))
  expect(card.getAttribute('aria-busy')).toBe('false')
  expect(ui.queryByText('已回答')).toBeNull()
  await act(async () => {
    fireEvent.click(ui.getByRole('button', { name: 'List' }))
  })
  expect(submit).toHaveBeenCalledExactlyOnceWith(['b'])
})
