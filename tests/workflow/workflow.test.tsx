import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import {
  ChatTranscript,
  MessageBranches,
  RunTimeline,
  ToolApproval,
  type RunStep,
} from '../../packages/ui/src/workflow'
import { ThemeProvider } from '../../packages/ui/src/provider'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
const messages = [
  { id: 'one', children: 'Turn left' },
  { id: 'two', children: 'Go north' },
  { id: 'three', children: 'Continue' },
]
function deferred() {
  let resolve = () => {}
  const promise = new Promise<void>((ok) => {
    resolve = ok
  })
  return { promise, resolve }
}

it('pauses when reading history and restores the same message when old and new rows arrive together', () => {
  const rows = Array.from({ length: 12 }, (_, n) => ({ id: String(n), children: 'Message ' + n }))
  let offset = 0
  const disconnect = vi.fn(),
    observe = vi.fn()
  let resize = () => {}
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback
      }
      disconnect = disconnect
      observe = observe
    },
  )
  const bounds = (top: number, height: number) => ({
    width: 320,
    height,
    x: 0,
    y: top,
    top,
    left: 0,
    right: 320,
    bottom: top + height,
    toJSON: () => ({}),
  })
  const mock = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.classList.contains('au-transcript-row')) {
      return bounds(Array.from(this.parentElement!.children).indexOf(this) * 50 - offset, 50)
    }
    return bounds(0, 150)
  })
  const v = render(<ChatTranscript items={rows} />)
  const log = v.getByRole('log')
  const getHeight = () => log.querySelectorAll('.au-transcript-row').length * 50
  Object.defineProperties(log, {
    scrollHeight: { get: getHeight },
    clientHeight: { get: () => 150 },
    scrollTop: {
      get: () => offset,
      set: (n: number) => {
        offset = Math.min(n, getHeight() - 150)
      },
    },
  })
  act(() => resize())
  expect(offset).toBe(450)
  log.scrollTop = 90
  fireEvent.scroll(log)
  expect(log.getAttribute('aria-live')).toBe('off')
  const anchor = v.getByText('Message 1').getBoundingClientRect().top
  v.rerender(
    <ChatTranscript items={[{ id: 'a', children: 'Older' }, ...rows, { id: '13', children: 'New' }]} />,
  )
  expect(offset).toBe(140)
  expect(v.getByText('Message 1').getBoundingClientRect().top).toBe(anchor)
  fireEvent.click(v.getByRole('button', { name: '回到最新消息' }))
  expect(offset).toBe(550)
  expect(log.getAttribute('aria-live')).toBe('polite')
  expect(document.activeElement).toBe(log)
  v.unmount()
  expect(disconnect).toHaveBeenCalledTimes(1)
  mock.mockRestore()
})
it('blocks duplicate history loading, handles failure and stops offering exhausted history', async () => {
  const task = deferred()
  const load = vi.fn().mockRejectedValueOnce(Error()).mockReturnValueOnce(task.promise)
  const v = render(<ChatTranscript items={messages} onLoadOlder={load} />)
  const button = v.getByRole('button', { name: '加载更早的消息' })
  await act(async () => {
    fireEvent.click(button)
  })
  expect(v.getByRole('alert')).toBeTruthy()
  fireEvent.click(button)
  fireEvent.click(button)
  expect(load).toHaveBeenCalledTimes(2)
  await act(async () => task.resolve())
  expect(v.queryByRole('alert')).toBeNull()
  v.rerender(<ChatTranscript items={messages} hasMore={false} onLoadOlder={load} />)
  expect(v.queryByRole('button')).toBeNull()
})
it('requires a reason to reject, preserves the decision, and never executes a tool', async () => {
  const decide = vi.fn()
  const v = render(<ToolApproval id="request-a" title="Plan" onDecision={decide} />)
  const reject = v.getByRole('button', { name: '拒绝' })
  fireEvent.click(reject)
  expect(decide).not.toHaveBeenCalled()
  const reason = v.getByRole('textbox')
  expect(document.activeElement).toBe(reason)
  expect(v.getByRole('alert')).toBeTruthy()
  fireEvent.change(reason, { target: { value: '  Needs review  ' } })
  await act(async () => {
    fireEvent.click(reject)
  })
  expect(decide.mock.calls).toEqual([[{ id: 'request-a', decision: 'rejected', reason: 'Needs review' }]])
  expect(v.getByRole('status').textContent).toContain('Needs review')
  expect(v.queryByRole('button')).toBeNull()
  expect(v.queryByRole('textbox')).toBeNull()
})
it('deduplicates pending approval and never applies a stale decision to a different invocation', async () => {
  const task = deferred()
  const decide = vi.fn().mockReturnValue(task.promise)
  const v = render(<ToolApproval id="A" title="Create" onDecision={decide} />)
  const yes = v.getByRole('button', { name: '批准' })
  fireEvent.click(yes)
  fireEvent.click(yes)
  expect(decide).toHaveBeenCalledTimes(1)
  expect(v.getByRole('button', { name: '拒绝' }).hasAttribute('disabled')).toBe(true)
  v.rerender(<ToolApproval id="B" title="Review" onDecision={decide} />)
  await act(async () => task.resolve())
  expect(v.queryByRole('status')).toBeNull()
  expect(v.getByRole('button', { name: '批准' }).hasAttribute('disabled')).toBe(false)
  v.rerender(
    <ToolApproval id="B" title="Review" result={{ id: 'A', decision: 'approved', reason: 'Cached' }} />,
  )
  expect(v.getByRole('alert')).toBeTruthy()
  expect(v.queryByText('Cached')).toBeNull()
  expect(v.queryByRole('button')).toBeNull()
})
it('permits retry after a rejected approval callback and shows server results read-only', async () => {
  const submit = vi.fn().mockRejectedValueOnce(new Error('secret')).mockResolvedValueOnce(undefined)
  const v = render(<ToolApproval id="T" title="Review" onDecision={submit} />)
  await act(async () => {
    fireEvent.click(v.getByRole('button', { name: '批准' }))
  })
  expect(v.getByRole('alert').textContent).not.toContain('secret')
  await act(async () => {
    fireEvent.click(v.getByRole('button', { name: '批准' }))
  })
  expect(submit).toHaveBeenCalledTimes(2)
  expect(v.getByRole('status').textContent).toContain('已记录你的选择：批准')
  v.rerender(
    <ToolApproval id="T" title="Review" result={{ id: 'T', decision: 'rejected', reason: 'Policy' }} />,
  )
  expect(v.getByRole('status').textContent).toContain('Policy')
  expect(v.queryByRole('button')).toBeNull()
})
it('tracks independent parallel steps and requests retry and cancellation only for eligible IDs', async () => {
  const steps: RunStep[] = [
    { id: 'a', status: 'success', title: 'Start' },
    { id: 'b', status: 'running', title: 'Train', parallel: 'batch' },
    { id: 'c', status: 'error', title: 'Bus', parallel: 'batch' },
    { id: 'd', status: 'cancelled', title: 'Finish' },
  ]
  const task = deferred()
  const retry = vi.fn().mockReturnValue(task.promise)
  const cancel = vi.fn()
  const v = render(
    <ThemeProvider locale="en-US">
      <RunTimeline items={steps} onCancel={cancel} onRetry={retry} />
    </ThemeProvider>,
  )
  expect(v.getAllByText('Parallel group batch')).toHaveLength(2)
  expect(v.getAllByRole('button')).toHaveLength(2)
  const b = v.getByRole('button', { name: 'Retry' })
  fireEvent.click(b)
  fireEvent.click(b)
  await act(async () => {
    fireEvent.click(v.getByRole('button', { name: 'Cancel' }))
  })
  expect(cancel.mock.calls).toEqual([['b']])
  expect(retry.mock.calls).toEqual([['c']])
  expect(v.getByText('Cancellation requested')).toBeTruthy()
  await act(async () => task.resolve())
  const row = within(v.getByRole('listitem', { name: 'Bus' }))
  expect(row.getByText('Failed')).toBeTruthy()
  expect(row.getByText('Retry requested')).toBeTruthy()
})
it('switches message versions with buttons and arrow keys and guards regeneration', async () => {
  const changed = vi.fn(),
    task = deferred()
  const regenerate = vi.fn().mockReturnValue(task.promise)
  const v = render(
    <MessageBranches items={messages} defaultValue="two" onChange={changed} onRegenerate={regenerate} />,
  )
  expect(v.getByText('Go north')).toBeTruthy()
  fireEvent.keyDown(v.getByRole('group'), { key: 'ArrowLeft' })
  expect(v.getByRole('button', { name: '上一版' }).hasAttribute('disabled')).toBe(true)
  expect(changed).toHaveBeenCalledWith('one')
  fireEvent.click(v.getByRole('button', { name: '下一版' }))
  const generate = v.getByRole('button', { name: '重新生成' })
  fireEvent.click(generate)
  fireEvent.click(generate)
  expect(regenerate.mock.calls).toEqual([['two']])
  fireEvent.keyDown(v.getByRole('group'), { key: 'End' })
  await act(async () => task.resolve())
  expect(v.getByText('Continue')).toBeTruthy()
  expect(v.queryByText('已请求新版本')).toBeNull()
})
it('keeps controlled branches stable, mirrors direction in RTL and supports the empty state', () => {
  const changed = vi.fn()
  const v = render(
    <ThemeProvider locale="en-US" dir="rtl">
      <MessageBranches items={messages} value="one" onChange={changed} />
    </ThemeProvider>,
  )
  fireEvent.keyDown(v.getByRole('group'), { key: 'ArrowLeft' })
  expect(changed).toHaveBeenCalledWith('two')
  expect(v.getByText('Turn left')).toBeTruthy()
  v.rerender(<MessageBranches items={[]} />)
  expect(v.getByText('暂无版本')).toBeTruthy()
  expect(v.queryByRole('button')).toBeNull()
})
it('renders every workflow component on the server with translated labels', () => {
  const markup = renderToString(
    <ThemeProvider locale="en-US">
      <ChatTranscript items={messages} />
      <ToolApproval
        id="r1"
        title="Authorize"
        result={{ id: 'r1', reason: 'Host policy', decision: 'rejected' }}
      />
      <RunTimeline items={[{ id: 'call', title: 'Call', status: 'running' }]} />
      <MessageBranches items={messages} />
    </ThemeProvider>,
  )
  expect(markup).toContain('Chat transcript')
  expect(markup).toContain('Rejected')
  expect(markup).toContain('Running')
  expect(markup).toContain('Previous version')
})

it('keeps controlled approval pending until a matching service response arrives, even after callback completion', async () => {
  const send = vi.fn()
  const renderCard = (result: React.ComponentProps<typeof ToolApproval>['result']) => (
    <ThemeProvider locale="en-US">
      <ToolApproval title="Archive" id="X1" result={result} onDecision={send} />
    </ThemeProvider>
  )
  const v = render(renderCard(null))
  await act(async () => {
    fireEvent.click(v.getByRole('button', { name: 'Approve' }))
  })
  expect(send.mock.calls).toEqual([[{ id: 'X1', decision: 'approved', reason: '' }]])
  expect(v.getByRole('status').textContent).toContain('Waiting for confirmation')
  expect(v.queryByText('Approved')).toBeNull()
  expect(v.queryByRole('button')).toBeNull()
  v.rerender(renderCard({ id: 'X2', decision: 'approved', reason: 'Wrong request' }))
  expect(v.getByRole('alert')).toBeTruthy()
  expect(v.queryByText('Wrong request')).toBeNull()
  expect(v.queryByRole('button')).toBeNull()
  v.rerender(renderCard(null))
  expect(v.getByRole('status').textContent).toContain('Waiting for confirmation')
  v.rerender(renderCard({ id: 'X1', decision: 'rejected', reason: 'No access' }))
  expect(v.getByRole('status').textContent).toContain('Rejected')
  expect(v.getByRole('status').textContent).toContain('No access')
  expect(v.queryByText('Approved')).toBeNull()
  expect(send).toHaveBeenCalledTimes(1)
})

it('keeps both actions unavailable with no handler while allowing a confirmed result to be read', () => {
  const v = render(<ToolApproval id="R2" title="Plan" />)
  for (const button of v.getAllByRole('button')) {
    expect(button.hasAttribute('disabled')).toBe(true)
    fireEvent.click(button)
  }
  expect(v.getByRole('textbox').hasAttribute('disabled')).toBe(true)
  expect(v.queryByRole('status')).toBeNull()
  v.rerender(<ToolApproval id="R2" title="Plan" result={null} />)
  expect(v.getByRole('button', { name: '批准' }).hasAttribute('disabled')).toBe(true)
  v.rerender(
    <ToolApproval id="R2" title="Plan" result={{ id: 'R2', decision: 'approved', reason: 'Allowed' }} />,
  )
  expect(v.queryByRole('button')).toBeNull()
  expect(v.getByRole('status').textContent).toBe('已批准Allowed')
  expect(v.getByRole('status').dataset).toMatchObject({ source: 'server', result: 'approved' })
})

it('allows a controlled retry only after a failure and never double submits or retains the draft as an approval', async () => {
  const task = deferred()
  const send = vi
    .fn()
    .mockRejectedValueOnce(new Error('Network failed'))
    .mockReturnValueOnce(task.promise)
  const v = render(<ToolApproval id="call1" title="Proceed" result={null} onDecision={send} />)
  fireEvent.change(v.getByRole('textbox'), { target: { value: 'Please confirm' } })
  const approve = v.getByRole('button', { name: '批准' })
  await act(async () => {
    fireEvent.click(approve)
  })
  expect(v.getByRole('alert').textContent).toContain('提交失败')
  expect(approve.hasAttribute('disabled')).toBe(false)
  fireEvent.click(approve)
  fireEvent.click(approve)
  expect(v.getByRole('button', { name: '拒绝' }).hasAttribute('disabled')).toBe(true)
  expect(send).toHaveBeenCalledTimes(2)
  await act(async () => task.resolve())
  expect(v.getByRole('status').textContent).toBe('决定已提交，等待确认')
  expect(v.queryByText('已批准')).toBeNull()
  v.rerender(<ToolApproval id="call1" title="Proceed" onDecision={send} />)
  expect(v.queryByText('已批准')).toBeNull()
  expect(v.queryByRole('button')).toBeNull()
  v.rerender(<ToolApproval id="call2" title="Proceed" result={null} onDecision={send} />)
  expect(v.getByRole('button', { name: '批准' }).hasAttribute('disabled')).toBe(false)
  expect((v.getByRole('textbox') as HTMLTextAreaElement).value).toBe('')
})

it('marks an uncontrolled callback receipt as local and cannot reuse it as a confirmed service decision', async () => {
  const send = vi.fn()
  const v = render(<ToolApproval id="R" title="Plan" onDecision={send} />)
  await act(async () => {
    fireEvent.click(v.getByRole('button', { name: '批准' }))
  })
  const status = v.getByRole('status')
  // The reader's own choice must not look like an approval.
  expect(status.textContent).toBe('已记录你的选择：批准只保存在本页，还没有得到确认。')
  expect(status.dataset).toMatchObject({ source: 'local', result: 'approved' })
  v.rerender(<ToolApproval id="R" title="Plan" onDecision={send} result={null} />)
  expect(v.getByRole('status').textContent).toBe('决定已提交，等待确认')
  expect(v.queryByText('已批准')).toBeNull()
})

it('prevents duplicate actions if the owner temporarily clears a confirmed result and blocks malformed decisions', () => {
  const send = vi.fn()
  const v = render(
    <ToolApproval
      id="R"
      title="Plan"
      result={{ id: 'R', decision: 'approved', reason: 'Done' }}
      onDecision={send}
    />,
  )
  v.rerender(<ToolApproval id="R" title="Plan" result={null} onDecision={send} />)
  expect(v.queryByRole('button')).toBeNull()
  expect(v.queryByText('已批准')).toBeNull()
  const malformed = JSON.parse('{"id":"R","decision":"queued","reason":"Untrusted"}')
  v.rerender(<ToolApproval id="R" title="Plan" result={malformed} onDecision={send} />)
  expect(v.queryByRole('button')).toBeNull()
  expect(v.queryByText('Untrusted')).toBeNull()
  expect(v.getByRole('alert')).toBeTruthy()
  v.rerender(<ToolApproval id="R2" title="Plan" result={null} onDecision={send} />)
  expect(v.getByRole('button', { name: '批准' }).hasAttribute('disabled')).toBe(false)
  expect(send).not.toHaveBeenCalled()
})

it('preserves the cancellation lock as a queued step starts, then permits retry on failure', async () => {
  const cancellation = deferred()
  const onCancel = vi.fn(() => cancellation.promise)
  const onRetry = vi.fn()
  const timeline = (status: RunStep['status']) => (
    <RunTimeline items={[{ id: 'same', title: 'Task', status }]} onCancel={onCancel} onRetry={onRetry} />
  )
  const v = render(timeline('pending'))
  const cancel = () => v.getByRole('button', { name: /取消$/ })
  fireEvent.click(cancel())
  v.rerender(timeline('running'))
  expect(cancel().hasAttribute('disabled')).toBe(true)
  fireEvent.click(cancel())
  expect(onCancel.mock.calls).toEqual([['same']])
  await act(async () => cancellation.resolve())
  expect(v.getByText('已请求取消')).toBeTruthy()
  v.rerender(timeline('error'))
  await act(async () => {
    fireEvent.click(v.getByRole('button', { name: '重试' }))
  })
  expect(onRetry.mock.calls).toEqual([['same']])
})
