import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ChatTranscript, Sender, ThemeProvider, ToolApproval } from '@loie-ui/react'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('switches submission shortcuts without losing the draft or sending on held keys and composition', () => {
  const send = vi.fn()
  const view = render(<Sender submitOn="mod-enter" onSend={send} />)
  const input = screen.getByRole<HTMLTextAreaElement>('textbox')
  fireEvent.change(input, { target: { value: '第一行\n第二行' } })
  const enter = (props = {}) => fireEvent.keyDown(input, { key: 'Enter', ...props })
  expect(enter()).toBe(true)
  expect(enter({ metaKey: true, shiftKey: true })).toBe(true)
  expect(enter({ ctrlKey: true, isComposing: true })).toBe(true)
  expect(enter({ ctrlKey: true, keyCode: 229 })).toBe(true)
  expect(enter({ metaKey: true, repeat: true })).toBe(false)
  expect(send).not.toHaveBeenCalled()
  expect(enter({ ctrlKey: true })).toBe(false)
  expect(send).toHaveBeenCalledWith('第一行\n第二行')
  fireEvent.change(input, { target: { value: '再发' } })
  enter({ metaKey: true })
  expect(send).toHaveBeenCalledTimes(2)
  fireEvent.change(input, { target: { value: '草稿' } })
  view.rerender(<Sender submitOn="button" onSend={send} />)
  expect(enter({ metaKey: true })).toBe(true)
  expect(enter()).toBe(true)
  expect(input.value).toBe('草稿')
  const submit = screen.getByRole('button')
  expect(submit.getAttribute('aria-keyshortcuts')).toBeNull()
  fireEvent.click(submit)
  expect(send.mock.calls.at(-1)).toEqual(['草稿'])
})

it('caps draft height, listens for wrapping once and tears down the observer on opt-out', () => {
  const disconnect = vi.fn()
  const observe = vi.fn()
  let resize = () => {}
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(fn: () => void) {
        resize = fn
      }
      disconnect = disconnect
      observe = observe
    },
  )
  const view = render(<Sender autoSize={{ minRows: 2, maxRows: 4 }} />)
  const input = screen.getByRole<HTMLTextAreaElement>('textbox')
  let width = 200,
    height = 120
  Object.defineProperties(input, {
    clientWidth: { get: () => width },
    scrollHeight: { get: () => height },
  })
  input.style.lineHeight = '20px'
  input.style.paddingBlock = '0px'
  fireEvent.change(input, { target: { value: '测试' } })
  expect(input.rows).toBe(2)
  expect(input.style.height).toBe('80px')
  expect(input.style.overflowY).toBe('auto')
  width = 860
  height = 15
  act(() => resize())
  expect(input.style.height).toBe('40px')
  expect(input.style.overflowY).toBe('hidden')
  expect(observe).toHaveBeenCalledTimes(1)
  view.rerender(<Sender />)
  expect(disconnect).toHaveBeenCalledTimes(1)
  expect(input.style.height).toBe('')
  expect(input.style.overflowY).toBe('')
  expect(input.value).toBe('测试')
})

const rows = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: String(i), children: 'row ' + i }))
it('presents local history in pages before requesting remote history and keeps mounted rows', async () => {
  const load = vi.fn()
  const view = render(<ChatTranscript items={[]} historyPageSize={12} onLoadOlder={load} />)
  const initial = rows(10000)
  const page = (items: ReturnType<typeof rows>) => (
    <ChatTranscript items={items} historyPageSize={12} onLoadOlder={load} />
  )
  view.rerender(page(initial))
  const count = () => view.container.querySelectorAll('.au-transcript-row').length
  expect(count()).toBe(12)
  const first = view.getByText('row 9988')
  view.rerender(page([...initial, { id: 'next', children: 'extra' }]))
  expect(view.getByText('row 9988')).toBe(first)
  expect(count()).toBe(13)
  fireEvent.click(view.getByRole('button'))
  expect(count()).toBe(25)
  expect(load).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(view.getByRole('log'))
  view.rerender(page(rows(6)))
  expect(count()).toBe(6)
  await act(async () => {
    fireEvent.click(view.getByRole('button'))
  })
  expect(load).toHaveBeenCalledOnce()
})

it('counts only appended IDs while paused and announces a single following change per transition', () => {
  const notify = vi.fn()
  const page = (items: ReturnType<typeof rows>) => (
    <ChatTranscript items={items} onFollowChange={notify} />
  )
  const view = render(page(rows(6)))
  const log = view.getByRole('log')
  Object.defineProperties(log, { scrollHeight: { get: () => 500 }, clientHeight: { get: () => 100 } })
  fireEvent.scroll(log, { target: { scrollTop: 200 } })
  fireEvent.scroll(log, { target: { scrollTop: 160 } })
  view.rerender(page([{ id: 'older', children: 'older' }, ...rows(6), { id: 'added', children: 'a' }]))
  expect(view.getByText('1 条新消息')).toBeTruthy()
  view.rerender(
    page([
      { id: 'older', children: 'older' },
      ...rows(6),
      { id: 'added', children: 'a much longer string' },
    ]),
  )
  expect(view.getByText('1 条新消息')).toBeTruthy()
  expect(notify.mock.calls).toEqual([[false]])
  fireEvent.click(view.getByRole('button', { name: '回到最新消息' }))
  expect(view.queryByText('1 条新消息')).toBeNull()
  expect(notify.mock.calls).toEqual([[false], [true]])
  expect(document.activeElement).toBe(log)
})

it('restores an outstanding approval and its controlled reason after remount; receipt cannot steal focus', async () => {
  let done!: () => void
  const propose = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        done = resolve
      }),
  )
  const change = vi.fn()
  const content = (id: string, pending = false) => (
    <ThemeProvider locale="en-US">
      <ToolApproval
        title="Assign"
        id={id}
        result={null}
        pending={pending}
        reason="keep"
        onReasonChange={change}
        onDecision={propose}
      />
      <Sender />
    </ThemeProvider>
  )
  const v = render(content('A'))
  const field = v.getByLabelText('Reason (required for rejection)') as HTMLTextAreaElement
  fireEvent.change(field, { target: { value: 'draft' } })
  expect(change).toHaveBeenCalledWith('draft')
  expect(field.value).toBe('keep')
  const approve = v.getByRole('button', { name: 'Approve' })
  approve.focus()
  fireEvent.click(approve)
  const composer = v.getByLabelText('Message')
  composer.focus()
  await act(async () => {
    done()
  })
  expect(document.activeElement).toBe(composer)
  v.rerender(content('B'))
  v.rerender(content('A', true))
  expect(v.getByRole('status').textContent).toMatch(/Waiting for confirmation/)
  expect(v.queryByRole('button', { name: 'Approve' })).toBeNull()
  expect(propose).toHaveBeenCalledOnce()
})

it('does not reuse a pressed Stop button to send a draft when the producer finishes', () => {
  const onSend = vi.fn()
  const onStop = vi.fn()
  const props = { defaultValue: 'still editing', onSend, onStop }
  const v = render(<Sender {...props} busy />)
  const stop = v.getByRole('button', { name: '停止生成' })
  fireEvent.pointerDown(stop)
  v.rerender(<Sender {...props} />)
  const send = v.getByRole('button', { name: '发送' })
  expect(stop.isConnected).toBe(false)
  expect(send).not.toBe(stop)
  fireEvent.pointerUp(send)
  fireEvent.click(stop)
  expect(onSend).not.toHaveBeenCalled()
  expect(onStop).not.toHaveBeenCalled()
  expect(v.getByDisplayValue('still editing')).toBe(v.getByRole('textbox'))
  fireEvent.click(send)
  expect(onSend).toHaveBeenCalledWith('still editing')
  v.rerender(<Sender {...props} busy />)
  expect(send.isConnected).toBe(false)
})
