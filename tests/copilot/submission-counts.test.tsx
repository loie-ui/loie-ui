import { StrictMode, useState } from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ShowChoices, ThemeProvider, type ApprovalDecision } from '@loie-ui/react'
import Copilot from '../../site/copilot'
import type { CopilotAdapter } from '../../site/copilot-session'

afterEach(cleanup)

// Both native clicks must reach the same live button. Clicking a detached
// element a second time would not exercise the component's submission lock.
function rapidPair(button: HTMLElement) {
  const received = vi.fn()
  button.addEventListener('click', received)
  try {
    act(() => {
      for (let i = 0; i < 2; i++) {
        expect(button.isConnected).toBe(true)
        button.click()
      }
    })
    expect(received).toHaveBeenCalledTimes(2)
  } finally {
    button.removeEventListener('click', received)
  }
}

const action = (name: string | RegExp) => screen.getByRole('button', { name })
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

it('A03-3 submits one decision for two rapid clicks and never reports assignment before confirmation', async () => {
  const verdict = deferred<ApprovalDecision>()
  const assigned = deferred<Awaited<ReturnType<CopilotAdapter['readAssignment']>>>()
  const decide = vi.fn<CopilotAdapter['decide']>(() => verdict.promise)
  const readAssignment = vi.fn<CopilotAdapter['readAssignment']>(() => assigned.promise)
  const adapter: CopilotAdapter = {
    createId: () => 'transfer-1',
    connect: (_, stream) => {
      stream.push(1, '请核对处理组')
      stream.finish(1)
    },
    decide,
    readAssignment,
  }
  render(
    <StrictMode>
      <ThemeProvider>
        <Copilot adapter={adapter} />
      </ThemeProvider>
    </StrictMode>,
  )
  fireEvent.click(action('转交工单'))
  rapidPair(action('批准'))
  expect(decide).toHaveBeenCalledTimes(1)
  expect(decide.mock.calls[0][0]).toMatchObject({
    id: 'transfer-1',
    ticketId: 'T-404',
    decision: { id: 'transfer-1', decision: 'approved' },
  })
  expect(screen.getByText(/决定已提交/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: '批准' })).toBeNull()
  expect(screen.queryByText('已批准')).toBeNull()
  expect(screen.queryByText(/已转交/)).toBeNull()
  expect(readAssignment).not.toHaveBeenCalled()

  await act(async () => verdict.resolve({ id: 'transfer-1', decision: 'approved', reason: '' }))
  expect(screen.getByText('已批准')).toBeTruthy()
  expect(screen.getByText('等待转交结果')).toBeTruthy()
  expect(screen.queryByText(/已转交/)).toBeNull()
  expect(readAssignment).toHaveBeenCalledTimes(1)
  expect(readAssignment.mock.calls[0][0]).toMatchObject({ id: 'transfer-1', ticketId: 'T-404' })

  await act(async () => assigned.resolve({ id: 'transfer-1', ticketId: 'T-404', status: 'assigned' }))
  expect(screen.getAllByText('已转交至数据服务组')).toHaveLength(1)
  expect(action(/^T-404 .*已转交/)).toBeTruthy()
  expect(decide).toHaveBeenCalledTimes(1)
  expect(readAssignment).toHaveBeenCalledTimes(1)
})

it('A04 reconnects to the original answer and issues exactly one follow-up, leaving the draft alone', () => {
  let nextId = 0
  const connect = vi.fn<CopilotAdapter['connect']>()
  const adapter: CopilotAdapter = {
    createId: () => 'answer-' + ++nextId,
    supportsResume: true,
    connect,
    decide: vi.fn(),
    readAssignment: vi.fn(),
  }
  render(
    <StrictMode>
      <ThemeProvider>
        <Copilot adapter={adapter} />
      </ThemeProvider>
    </StrictMode>,
  )
  fireEvent.click(action('建议如何排查？'))
  const first = connect.mock.calls[0][1]
  act(() => {
    first.push(1, '先看任务详情。')
    first.fail()
  })
  fireEvent.click(action(/^T-401 /))
  fireEvent.click(action(/^T-404 /))
  fireEvent.click(action('继续接收'))
  expect(connect).toHaveBeenCalledTimes(2)
  const resumed = connect.mock.calls[1][1]
  expect(resumed.messageId).toBe(first.messageId)
  expect(resumed.after).toBe(1)
  act(() => {
    resumed.push(1, '先看任务详情。')
    resumed.push(2, '\n\n1. 用原账号试下载。\n2. 记录任务编号并检查打包日志。')
    resumed.finish(2)
  })
  const draft = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: '消息内容' })
  fireEvent.change(draft(), { target: { value: '之后再问' } })
  rapidPair(action('帮我拟一份回复'))
  expect(
    connect.mock.calls.map(([question, stream]) => [question.ticketId, question.intent, stream.after]),
  ).toEqual([
    ['T-404', 'steps', 0],
    ['T-404', 'steps', 1],
    ['T-404', 'reply', 0],
  ])
  const [question, reply] = connect.mock.calls[2]
  expect(question.question).toBe('帮我拟一份回复')
  expect(reply.messageId).not.toBe(first.messageId)
  act(() => {
    reply.push(1, '请提供导出任务编号，附件能否单独下载？')
    reply.finish(1)
  })
  fireEvent.click(action(/^T-401 /))
  fireEvent.click(action(/^T-404 /))
  const log = within(screen.getByRole('log'))
  expect(log.getAllByText('先看任务详情。')).toHaveLength(1)
  expect(log.getAllByText('请提供导出任务编号，附件能否单独下载？')).toHaveLength(1)
  expect(draft().value).toBe('之后再问')
  expect(connect).toHaveBeenCalledTimes(3)
  expect(adapter.decide).not.toHaveBeenCalled()
})

// The documentation demo has no service. Observe the published onSubmit
// contract separately, using the same single-choice and free-text actions.
it('D02 submits the preset and the custom answer once each, with no event on either reset', () => {
  const submit = vi.fn<(values: string[]) => void>()
  function Question() {
    const [round, reset] = useState(0)
    return (
      <>
        <ShowChoices
          key={round}
          question="本次分析的重点是什么？"
          allowOther
          options={[
            { value: 'response', label: '响应时间' },
            { value: 'cost', label: '调用成本' },
          ]}
          onSubmit={submit}
        />
        <button type="button" onClick={() => reset(round + 1)}>
          重新选择
        </button>
      </>
    )
  }
  render(
    <StrictMode>
      <ThemeProvider>
        <Question />
      </ThemeProvider>
    </StrictMode>,
  )
  rapidPair(action('调用成本'))
  expect(submit.mock.calls).toEqual([[['cost']]])
  expect(screen.getByRole('status').textContent).toContain('调用成本')
  const resetQuestion = () => {
    fireEvent.click(action('重新选择'))
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: '其他' }).value).toBe('')
    expect(action('发送').hasAttribute('disabled')).toBe(true)
  }
  resetQuestion()
  expect(submit).toHaveBeenCalledTimes(1)
  const text = '按地区查看失败率'
  fireEvent.change(screen.getByRole('textbox', { name: '其他' }), { target: { value: text } })
  rapidPair(action('发送'))
  expect(screen.getByRole('status').textContent).toContain(text)
  expect(submit.mock.calls).toEqual([[['cost']], [[text]]])
  resetQuestion()
  expect(submit).toHaveBeenCalledTimes(2)
})

// The follow-up card is controlled. Count the component callback separately
// from connect, which has an independent single-stream guard.
it('A04 emits one controlled choice before the parent can commit its answer', () => {
  const submit = vi.fn<(values: string[]) => void>()
  function FollowUp() {
    const [answer, setAnswer] = useState<string[]>([])
    return (
      <ShowChoices
        submitted={answer.length > 0}
        value={answer}
        question="下一步怎么处理？"
        options={[{ value: 'reply', label: '帮我拟一份回复' }]}
        onSubmit={(values) => {
          submit(values)
          setAnswer(values)
        }}
      />
    )
  }
  render(
    <StrictMode>
      <ThemeProvider>
        <FollowUp />
      </ThemeProvider>
    </StrictMode>,
  )
  rapidPair(action('帮我拟一份回复'))
  expect(screen.getByRole('status').textContent).toContain('帮我拟一份回复')
  expect(submit.mock.calls).toEqual([[['reply']]])
})
