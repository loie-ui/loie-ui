import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { ThemeProvider, themeNames } from '../../packages/ui/src/provider'
import {
  AppShell,
  PageHeader,
  TableToolbar,
  UploadQueue,
  updateUploadQueue,
  TagsInput,
  Mentions,
  ScrollArea,
  VirtualList,
  type UploadQueueItem,
} from '../../packages/ui/src/enterprise'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function resize(width: number) {
  vi.stubGlobal('innerWidth', width)
  fireEvent(window, new Event('resize'))
}
it('keeps the desktop preference and draft across drawer round trips and restores trigger focus', () => {
  resize(1280)
  const toggle = vi.fn()
  const v = render(
    <ThemeProvider locale="en-US">
      <AppShell nav={<a href="#home">Home</a>} onMobileOpenChange={toggle} aside="Notes">
        <input aria-label="Draft" />
      </AppShell>
    </ThemeProvider>,
  )
  const draft = v.getByRole('textbox') as HTMLInputElement
  fireEvent.change(draft, { target: { value: 'saved' } })
  fireEvent.click(v.getByRole('button', { name: 'Collapse navigation' }))
  expect(v.queryByRole('navigation')).toBeNull()
  resize(375)
  const open = v.getByRole('button', { name: 'Open navigation' })
  fireEvent.click(open)
  const drawer = v.getByRole('dialog')
  const link = within(drawer).getByRole('link')
  link.focus()
  fireEvent(drawer, new Event('cancel', { bubbles: false, cancelable: true }))
  expect(document.activeElement).toBe(open)
  expect(v.queryByRole('dialog')).toBeNull()
  fireEvent.click(open)
  resize(1280)
  expect(v.getByRole('button', { name: 'Expand navigation' })).toBeTruthy()
  resize(375)
  expect(v.queryByRole('dialog')).toBeNull()
  expect(toggle.mock.calls).toEqual([[true], [false], [true], [false]])
  expect(v.getByRole('textbox')).toBe(draft)
  expect(draft.value).toBe('saved')
})
it('routes breadcrumb and back actions independently from page actions', () => {
  const back = vi.fn(),
    navigate = vi.fn(),
    save = vi.fn()
  const v = render(
    <PageHeader
      title="Projects"
      level={2}
      onBack={back}
      breadcrumbs={[{ label: 'Home', onClick: navigate }, { label: 'Projects' }]}
      actions={<button onClick={save}>Save</button>}
    />,
  )
  expect(v.getByRole('heading', { level: 2 }).textContent).toBe('Projects')
  expect(v.container.querySelector('[aria-current=page]')?.textContent).toBe('Projects')
  for (const name of ['返回', 'Home', 'Save']) fireEvent.click(v.getByRole('button', { name }))
  for (const callback of [back, navigate, save]) expect(callback).toHaveBeenCalledTimes(1)
})
it('batches all selected keys and emits one filter removal for page one', () => {
  const remove = vi.fn(),
    clear = vi.fn(),
    batch = vi.fn(),
    reset = vi.fn()
  const v = render(
    <TableToolbar
      selectedKeys={[2, 10, 2, 900]}
      filters={[{ key: 'tag', label: 'AI' }]}
      onClearSelection={clear}
      onClearFilters={reset}
      onRemoveFilter={remove}
      actions={(keys) => (
        <>
          <button disabled>Skip</button>
          <button onClick={() => batch(keys)}>Apply</button>
        </>
      )}
    />,
  )
  const chip = v.getByRole('button', { name: '移除筛选 AI' })
  const apply = v.getByText('Apply')
  expect(v.getByRole('status').textContent).toContain('3')
  fireEvent.keyDown(chip, { key: 'ArrowLeft' })
  expect(document.activeElement).toBe(apply)
  fireEvent.click(apply)
  expect(batch).toHaveBeenCalledWith([2, 10, 900])
  fireEvent.click(chip)
  expect(remove.mock.calls).toEqual([['tag', 1]])
  fireEvent.click(v.getByText('清空选择'))
  fireEvent.click(v.getByText('清空筛选'))
  expect(clear).toHaveBeenCalledTimes(1)
  expect(reset.mock.calls).toEqual([[1]])
})

const queue: UploadQueueItem[] = [
  { id: 'a', name: 'same.pdf', status: 'uploading', attempt: 1, progress: 38 },
  { id: 'b', name: 'same.pdf', status: 'error', attempt: 2, error: 'Offline' },
]
it('dispatches by ID and attempt for duplicate filenames, and passes through file selections', () => {
  const retry = vi.fn(),
    cancel = vi.fn(),
    remove = vi.fn(),
    add = vi.fn()
  const v = render(
    <ThemeProvider locale="en-US">
      <UploadQueue items={queue} onAdd={add} onRetry={retry} onCancel={cancel} onRemove={remove} />
    </ThemeProvider>,
  )
  expect(v.getByRole('progressbar').getAttribute('value')).toBe('38')
  fireEvent.click(v.getByRole('button', { name: 'Cancel same.pdf 1' }))
  fireEvent.click(v.getByRole('button', { name: 'Retry same.pdf 2' }))
  fireEvent.click(v.getByRole('button', { name: 'Remove same.pdf 2' }))
  expect(cancel).toHaveBeenCalledWith('a', 1)
  expect(retry).toHaveBeenCalledWith('b', 2)
  expect(remove).toHaveBeenCalledWith('b', 2)
  const files = [new File(['a'], 'same.pdf'), new File(['b'], 'same.pdf')]
  fireEvent.change(v.getByLabelText('Choose files'), { target: { files } })
  expect(add).toHaveBeenCalledWith(files)
})
it('ignores progress after cancellation, out of order progress, and completions from old retries', () => {
  const event = { id: 'a', attempt: 1, status: 'uploading', progress: 15 } as const
  expect(updateUploadQueue(queue, event)).toEqual(queue)
  const canceled = updateUploadQueue(queue, { ...event, status: 'canceled' })
  expect(updateUploadQueue(canceled, { ...event, progress: 99 })).toEqual(canceled)
  const retried: UploadQueueItem[] = [{ ...queue[0], attempt: 2, progress: 0 }, queue[1]]
  expect(updateUploadQueue(retried, { ...event, status: 'success' })).toEqual(retried)
  const result = updateUploadQueue(retried, { ...event, attempt: 2, status: 'success' })
  expect(result[0].progress).toBe(100)
  expect(result[1]).toBe(queue[1])
})
it('commits after composition, de-duplicates pasted tags and resets repeated form values', async () => {
  const change = vi.fn()
  const v = render(
    <form>
      <TagsInput name="tags" required defaultValue={['Seed']} onChange={change} />
    </form>,
  )
  const field = v.getByRole('textbox') as HTMLInputElement
  const form = field.form!
  const tags = () => new FormData(form).getAll('tags')
  fireEvent.compositionStart(field)
  fireEvent.change(field, { target: { value: '文字' } })
  fireEvent.keyDown(field, { key: 'Enter' })
  expect(change).not.toHaveBeenCalled()
  fireEvent.compositionEnd(field)
  fireEvent.keyDown(field, { key: 'Enter' })
  fireEvent.paste(field, { clipboardData: { getData: () => '文字, A，B\n B; Seed' } })
  expect(tags()).toEqual(['Seed', '文字', 'A', 'B'])
  fireEvent.keyDown(field, { key: 'Backspace' })
  fireEvent.click(v.getByRole('button', { name: '移除标签 A' }))
  expect(tags()).toEqual(['Seed', '文字'])
  await act(async () => {
    form.reset()
    await Promise.resolve()
  })
  expect(tags()).toEqual(['Seed'])
  expect(change).toHaveBeenCalledTimes(4)
  fireEvent.keyDown(field, { key: 'Backspace' })
  fireEvent.change(field, { target: { value: 'unconfirmed' } })
  expect(form.checkValidity()).toBe(false)
})
it('respects controlled input values when the host declines an edit', () => {
  const onChange = vi.fn()
  const v = render(<TagsInput value={['First']} onChange={onChange} />)
  fireEvent.keyDown(v.getByRole('textbox'), { key: 'Backspace' })
  expect(onChange).toHaveBeenCalledWith([])
  expect(v.getByText('First')).toBeTruthy()
})
const options = [
  { label: 'Alice', value: 'alice' },
  { label: 'Alex', value: 'alex', disabled: true },
  { label: 'Amber', value: 'amber' },
]
it('skips disabled mentions and preserves text and caret to the right of a mention', () => {
  const mention = vi.fn()
  const v = render(<Mentions options={options} onMention={mention} />)
  const input = v.getByRole('combobox') as HTMLInputElement
  input.focus()
  fireEvent.change(input, { target: { value: 'user@alice' } })
  expect(v.queryByRole('listbox')).toBeNull()
  fireEvent.change(input, { target: { value: 'Hi @a today', selectionStart: 5, selectionEnd: 5 } })
  expect(v.getAllByRole('option')).toHaveLength(2)
  fireEvent.keyDown(input, { key: 'ArrowDown' })
  expect(input.getAttribute('aria-activedescendant')).toBe(v.getByRole('option', { name: /Amber/ }).id)
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(input.value).toBe('Hi @amber today')
  expect(input.selectionStart).toBe(9)
  expect(mention).toHaveBeenCalledWith(options[2])
  expect(v.queryByRole('listbox')).toBeNull()
})
it('handles IME, Escape and pointer choice without submitting the form', () => {
  const v = render(<Mentions options={options} />)
  const input = v.getByRole('combobox') as HTMLInputElement
  fireEvent.compositionStart(input)
  fireEvent.change(input, { target: { value: '@a' } })
  expect(v.queryByRole('listbox')).toBeNull()
  fireEvent.compositionEnd(input)
  expect(v.getByRole('listbox')).toBeTruthy()
  fireEvent.keyDown(input, { key: 'Escape' })
  expect(v.queryByRole('listbox')).toBeNull()
  fireEvent.click(input)
  fireEvent.click(v.getByRole('option', { name: /Alice/ }))
  expect(input.value).toBe('@alice ')
})
it('shows scroll hints only on edges with additional content', () => {
  const v = render(<ScrollArea height={100}>Tall</ScrollArea>)
  const view = v.getByRole('region')
  Object.defineProperties(view, { clientHeight: { value: 100 }, scrollHeight: { value: 300 } })
  function at(scrollTop: number) {
    fireEvent.scroll(view, { target: { scrollTop } })
    return [view.parentElement?.dataset.top, view.parentElement?.dataset.bottom]
  }
  expect(at(0)).toEqual(['false', 'true'])
  expect(at(90)).toEqual(['true', 'true'])
  expect(at(200)).toEqual(['true', 'false'])
})
it('windows 10,000 rows and keeps keyboard and scroll position valid when rows shrink', () => {
  const activate = vi.fn()
  const list = (length: number) => (
    <VirtualList
      items={Array.from({ length }, (_, i) => 'row-' + i)}
      rowHeight={40}
      height={120}
      overscan={2}
      itemKey={(item) => item}
      renderItem={(item) => item}
      onActivate={activate}
    />
  )
  const v = render(list(10000))
  const view = v.getByRole('listbox')
  expect(v.getAllByRole('option')).toHaveLength(5)
  fireEvent.scroll(view, { target: { scrollTop: 4000 } })
  expect(v.getAllByRole('option')).toHaveLength(7)
  fireEvent.keyDown(view, { key: 'End' })
  expect(view.scrollTop).toBe(399880)
  expect(v.getByText('row-9999').id).toBe(view.getAttribute('aria-activedescendant'))
  fireEvent.keyDown(view, { key: 'Enter' })
  expect(activate).toHaveBeenCalledWith('row-9999', 9999)
  fireEvent.keyDown(view, { key: 'PageUp' })
  expect(v.getByText('row-9996').getAttribute('aria-selected')).toBe('true')
  v.rerender(list(2))
  expect(view.scrollTop).toBe(0)
  expect(v.getAllByRole('option')).toHaveLength(2)
  v.rerender(list(0))
  expect(view.hasAttribute('aria-activedescendant')).toBe(false)
})
it('inherits locale and density across each theme and allows a local size override', () => {
  const v = render(
    <>
      {themeNames.map((theme) => (
        <ThemeProvider key={theme} theme={theme} locale="en-US" size="small">
          <TagsInput />
          <VirtualList size="large" items={['a']} renderItem={(item) => item} itemKey={(item) => item} />
        </ThemeProvider>
      ))}
    </>,
  )
  const fields = v.getAllByRole('textbox', { name: 'Tags' })
  expect(fields).toHaveLength(themeNames.length)
  for (const field of fields) expect(field.parentElement?.dataset.size).toBe('small')
  for (const list of v.getAllByRole('listbox')) expect(list.dataset.size).toBe('large')
})

it('accepts Chinese punctuation sent without keydown by a mobile keyboard', () => {
  const change = vi.fn()
  const v = render(<TagsInput onChange={change} />)
  const input = v.getByRole('textbox')
  fireEvent.change(input, { target: { value: '测试，' } })
  expect(change.mock.calls).toEqual([[['测试']]])
})

it('allows Chinese mentions adjacent to prose without inserting spaces before punctuation', () => {
  const v = render(<Mentions options={[{ label: '小明', value: '小明' }]} />)
  const input = v.getByRole('combobox') as HTMLInputElement
  fireEvent.change(input, { target: { value: '请@小，核对', selectionStart: 3, selectionEnd: 3 } })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(input.value).toBe('请@小明，核对')
})
