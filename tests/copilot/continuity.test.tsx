import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ThemeProvider, type ApprovalDecision, type ChatStreamConnection } from '@loie-ui/react'
import Copilot from '../../site/copilot'
import { type CopilotAdapter, type TicketQuestion } from '../../site/copilot-session'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})
const view = (adapter?: CopilotAdapter, en = false) => (
  <StrictMode>
    <ThemeProvider
      theme={en ? 'tide' : 'clover'}
      mode={en ? 'dark' : 'light'}
      size={en ? 'large' : 'small'}
      locale={en ? 'en-US' : 'zh-CN'}
    >
      <Copilot adapter={adapter} />
    </ThemeProvider>
  </StrictMode>
)
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const click = (name: string | RegExp) => fireEvent.click(button(name))
const log = () => within(screen.getByRole('log'))
const input = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: /^(消息内容|Message)$/ })
const change = (value: string) => fireEvent.change(input(), { target: { value } })
const tick = (ms = 3000) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
const toggle = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }))
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { resolve, promise }
}
function service() {
  let counter = 0
  const requests: { question: TicketQuestion; connection: ChatStreamConnection }[] = []
  const connect = vi.fn<CopilotAdapter['connect']>((question, connection) => {
    requests.push({ question, connection })
    if (question.intent === 'transfer') {
      connection.push(1, '需要确认')
      connection.finish(1)
    }
  })
  const adapter = {
    supportsResume: true,
    createId: vi.fn(() => 'request-' + ++counter),
    connect,
    decide: vi.fn<CopilotAdapter['decide']>(async ({ decision }) => decision),
    readAssignment: vi.fn<CopilotAdapter['readAssignment']>(async ({ ticketId, id }) => ({
      ticketId,
      id,
      status: 'assigned' as const,
    })),
  }
  return { adapter, requests }
}

it('interrupts only the next request, resumes the same answer across a locale change and follows one choice', async () => {
  const v = render(view())
  click('模拟设置')
  toggle('模拟中途断流')
  click('模拟设置')
  expect(screen.getByText('下次回答将中断')).toBeTruthy()
  click('建议如何排查？')
  await tick()
  expect(screen.queryByText('下次回答将中断')).toBeNull()
  expect(log().getByRole('alert').textContent).toContain('前 5 段')
  expect(log().getByText('任务详情')).toBeTruthy()
  change('草稿继续保留')
  click(/^T-401/)
  expect(log().queryByRole('alert')).toBeNull()
  v.rerender(view(undefined, true))
  click(/^T-404/)
  click('Resume')
  await tick()
  expect(log().getAllByText('任务详情')).toHaveLength(1)
  expect(log().getByText(/记录任务编号/)).toBeTruthy()
  expect(log().getAllByText('建议如何排查？')).toHaveLength(1)
  expect(input().value).toBe('草稿继续保留')
  const action = button('Prepare a response')
  fireEvent.click(action)
  fireEvent.click(action)
  await tick()
  expect(log().getAllByText('Draft reply')).toHaveLength(1)
  expect(log().getByText('Answered')).toBeTruthy()
  expect(input().value).toBe('草稿继续保留')
  expect(log().queryByRole('button', { name: 'Approve' })).toBeNull()
})

it('sends the exact original cursor and question on resume, fences late packets and preserves other tickets', () => {
  const { adapter, requests } = service()
  const v = render(view(adapter))
  change('查附件')
  click('发送')
  const first = requests[0].connection
  act(() => {
    first.push(1, '原文')
    first.fail()
  })
  change('草稿A')
  click(/^T-401/)
  change('草稿B')
  v.rerender(view(adapter, true))
  click(/^T-404/)
  click('Resume')
  const retry = requests[1].connection
  expect(retry.after).toBe(1)
  expect(retry.messageId).toBe(first.messageId)
  expect(requests[1].question).toEqual(requests[0].question)
  expect(requests[1].question.locale).toBe('zh-CN')
  act(() => {
    first.push(2, '过期')
    retry.push(1, '原文')
    retry.push(2, '继续')
    retry.finish(2)
  })
  expect(log().getByText('原文继续')).toBeTruthy()
  expect(log().queryByText(/过期/)).toBeNull()
  expect(input().value).toBe('草稿A')
  click(/^T-401/)
  expect(input().value).toBe('草稿B')
  expect(screen.queryByText('原文继续')).toBeNull()
})

it('keeps the reason and in-flight decision bound to the original ticket until an authoritative result arrives', async () => {
  const { adapter } = service()
  const decision = deferred<ApprovalDecision>()
  const assignment = deferred<Awaited<ReturnType<CopilotAdapter['readAssignment']>>>()
  adapter.decide.mockReturnValueOnce(decision.promise)
  adapter.readAssignment.mockReturnValueOnce(assignment.promise)
  const v = render(view(adapter))
  click('转交工单')
  fireEvent.change(log().getByRole('textbox'), { target: { value: '待复核' } })
  click(/^T-401/)
  click(/^T-404/)
  expect(log().getByRole<HTMLTextAreaElement>('textbox').value).toBe('待复核')
  const yes = button('批准')
  for (let i = 0; i < 5; i++) fireEvent.click(yes)
  expect(adapter.decide).toHaveBeenCalledOnce()
  expect(adapter.decide.mock.calls[0][0].decision).toEqual({
    id: 'request-1',
    reason: '待复核',
    decision: 'approved',
  })
  click(/^T-401/)
  click(/^T-404/)
  expect(log().queryByRole('button', { name: '批准' })).toBeNull()
  expect(log().getByText(/决定已提交/)).toBeTruthy()
  v.rerender(view(adapter, true))
  click(/^T-401/)
  await act(async () => decision.resolve({ id: 'request-1', decision: 'approved', reason: 'ok' }))
  expect(log().queryByText('Approved')).toBeNull()
  click(/^T-404/)
  expect(log().getByText('Approved')).toBeTruthy()
  expect(log().getByText('Awaiting transfer')).toBeTruthy()
  expect(screen.queryByRole('log', { name: /Data services/ })).toBeNull()
  expect(adapter.readAssignment).toHaveBeenCalledOnce()
  await act(async () => assignment.resolve({ id: 'request-1', ticketId: 'T-404', status: 'assigned' }))
  expect(screen.getByRole('log', { name: /Data services/ })).toBeTruthy()
  expect(adapter.decide).toHaveBeenCalledOnce()
})

it('rejects a mismatched decision and status; a read-only lookup never resubmits the approval', async () => {
  const { adapter } = service()
  adapter.decide.mockResolvedValueOnce({ id: 'wrong', decision: 'approved', reason: 'secret' })
  adapter.readAssignment
    .mockResolvedValueOnce({ ticketId: 'T-401', id: 'request-1', status: 'assigned' })
    .mockRejectedValueOnce(Error('secret'))
    .mockResolvedValueOnce({ ticketId: 'T-404', id: 'request-1', status: 'pending' })
  render(view(adapter))
  click('转交工单')
  await act(async () => {
    click('批准')
  })
  expect(log().getByRole('alert').textContent).toContain('审批结果未确认')
  expect(log().queryByText('已批准')).toBeNull()
  expect(adapter.readAssignment).not.toHaveBeenCalled()
  await act(async () => {
    click('重试原决定')
  })
  expect(adapter.decide).toHaveBeenCalledTimes(2)
  expect(adapter.decide.mock.calls[0][0].decision).toEqual(adapter.decide.mock.calls[1][0].decision)
  for (let i = 0; i < 3; i++) {
    expect(screen.queryByRole('log', { name: /数据服务组/ })).toBeNull()
    expect(screen.queryByText(/secret/)).toBeNull()
    await act(async () => {
      click('重新查询')
    })
  }
  expect(adapter.decide).toHaveBeenCalledTimes(2)
  expect(adapter.readAssignment).toHaveBeenCalledTimes(4)
  expect(screen.getByRole('log', { name: /数据服务组/ })).toBeTruthy()
})

it('respects a server denial even if the user proposed approval, and aborts pending work on unmount', async () => {
  const { adapter } = service()
  adapter.decide
    .mockResolvedValueOnce({ id: 'request-1', decision: 'rejected', reason: '权限已变更' })
    .mockReturnValueOnce(new Promise(() => {}))
  const v = render(view(adapter))
  click('转交工单')
  await act(async () => {
    click('批准')
  })
  expect(log().getByText('权限已变更')).toBeTruthy()
  expect(adapter.readAssignment).not.toHaveBeenCalled()
  click('转交工单')
  click('批准')
  const { signal } = adapter.decide.mock.calls[1][0]
  expect(signal.aborted).toBe(false)
  v.unmount()
  expect(signal.aborted).toBe(true)
})

it('retains the question on invalid or reused message IDs and does not expose service errors', () => {
  const { adapter, requests } = service()
  adapter.createId.mockReturnValueOnce(' ').mockReturnValueOnce('A').mockReturnValueOnce('A')
  render(view(adapter))
  change('保留')
  click('发送')
  expect(input().value).toBe('保留')
  expect(adapter.connect).not.toHaveBeenCalled()
  click('发送')
  act(() => requests[0].connection.fail())
  expect(log().getByText('读取回答失败')).toBeTruthy()
  change('不清空')
  click('发送')
  expect(input().value).toBe('不清空')
  expect(adapter.connect).toHaveBeenCalledOnce()
})

it('regenerates with a fresh ID when a service cannot replay, and preserves drafts on ID factory failure', () => {
  const { adapter, requests } = service()
  adapter.createId.mockImplementationOnce(() => {
    throw Error('private host details')
  })
  render(view({ ...adapter, supportsResume: undefined }))
  change('这条问题仍需发送')
  click('发送')
  expect(input().value).toBe('这条问题仍需发送')
  expect(screen.getByRole('alert').textContent).toContain('唯一的消息编号')
  expect(screen.queryByText(/private host/)).toBeNull()
  click('发送')
  const original = requests[0].connection
  act(() => {
    original.push(1, '已收到的文字')
    original.fail()
  })
  expect(log().getByText('已收到的文字')).toBeTruthy()
  expect(log().queryByRole('button', { name: '继续接收' })).toBeNull()
  click('重新生成')
  expect(requests[1].connection.messageId).not.toBe(original.messageId)
  expect(requests[1].connection.after).toBe(0)
  act(() => {
    original.push(2, '不应拼接')
    requests[1].connection.push(1, '完整的新回答')
    requests[1].connection.finish(1)
  })
  expect(log().getByText('完整的新回答')).toBeTruthy()
  expect(log().queryByText(/不应拼接|已收到的文字/)).toBeNull()
})

it('exercises delayed local receipts, retries only a status read, and releases the timer on unmount', async () => {
  const v = render(view())
  click('模拟设置')
  toggle('延迟审批和转交回执')
  toggle('模拟下次转交查询失败')
  click('转交工单')
  await tick()
  click('批准')
  expect(log().getByText(/决定已提交/)).toBeTruthy()
  await tick(1480)
  expect(log().getByText('已批准')).toBeTruthy()
  expect(log().getByText('等待转交结果')).toBeTruthy()
  await tick(1480)
  expect(log().getByText('无法确认转交结果')).toBeTruthy()
  click('重新查询')
  await tick(1500)
  expect(screen.getByRole('log', { name: /数据服务组/ })).toBeTruthy()
  click(/^T-401/)
  toggle('延迟审批和转交回执')
  click('转交工单')
  await tick()
  click('批准')
  expect(vi.getTimerCount()).toBeGreaterThan(0)
  v.unmount()
  expect(vi.getTimerCount()).toBe(0)
})

it('gives the follow-up choices back when no request could be made for them', async () => {
  const { adapter, requests } = service()
  render(view(adapter))
  click('建议如何排查？')
  act(() => {
    requests[0].connection.push(1, '先看任务详情。')
    requests[0].connection.finish(1)
  })
  await tick()
  adapter.createId.mockImplementationOnce(() => {
    throw new Error('no id')
  })
  const choice = () => button('帮我拟一份回复') as HTMLButtonElement
  click('帮我拟一份回复')
  await tick(100)
  expect(requests).toHaveLength(1)
  expect(choice().disabled).toBe(false)
  click('帮我拟一份回复')
  await tick(100)
  expect(requests.map((request) => request.question.intent)).toEqual(['steps', 'reply'])
  expect(log().getByText('已回答')).toBeTruthy()
})
