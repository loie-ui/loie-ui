import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@loie-ui/react'
import Copilot from '../../site/copilot'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const demo = (en = false) => (
  <StrictMode>
    <ThemeProvider locale={en ? 'en-US' : 'zh-CN'} mode={en ? 'dark' : 'light'}>
      <Copilot />
    </ThemeProvider>
  </StrictMode>
)
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: /消息内容|^Message$/ })
const input = (value: string) => fireEvent.change(field(), { target: { value } })
const advance = (ms = 3000) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })
const log = () => within(screen.getByRole('log'))

it('isolates drafts and transcripts, cancels on navigation and ignores late packets even after returning', () => {
  const timers = vi.spyOn(window, 'setInterval')
  const view = render(demo())
  input('查一下缺少的文件')
  fireEvent.keyDown(field(), { key: 'Enter', shiftKey: true })
  expect(field().value).toBe('查一下缺少的文件')
  fireEvent.keyDown(field(), { key: 'Enter' })
  expect(field().value).toBe('')
  const late = timers.mock.calls.find(([, ms]) => ms === 130)?.[0]
  if (typeof late !== 'function') throw new Error('Expected the mock stream to start')
  advance(520)
  input('追问导出时间')
  click(/^T-401/)
  expect(field().value).toBe('')
  expect(log().queryByText('查一下缺少的文件')).toBeNull()
  input('预约草稿')
  view.rerender(demo(true))
  expect(field().value).toBe('预约草稿')
  click('Suggest next steps')
  act(() => {
    late()
  })
  advance()
  expect(log().getByText('return timestamp')).toBeTruthy()
  expect(log().queryByText('查一下缺少的文件')).toBeNull()
  click(/^T-404/)
  expect(field().value).toBe('追问导出时间')
  expect(log().getByText('Generation stopped')).toBeTruthy()
  const partial = screen.getByRole('log').textContent
  act(() => {
    late()
  })
  expect(screen.getByRole('log').textContent).toBe(partial)
  click('Regenerate')
  act(() => {
    late()
  })
  advance()
  expect(log().getAllByText('查一下缺少的文件')).toHaveLength(1)
  expect(log().getByText('job details')).toBeTruthy()
  expect(log().queryByText('return timestamp')).toBeNull()
  expect(field().value).toBe('追问导出时间')
  click(/^T-401/)
  expect(field().value).toBe('预约草稿')
})

it('freezes partial output, retries in place, and opens the active ticket’s source', () => {
  render(demo())
  click(/^T-407/)
  click('建议如何排查？')
  advance(520)
  click('停止生成')
  const partial = screen.getByRole('log').textContent
  expect(partial).toContain('成员来源')
  advance()
  expect(screen.getByRole('log').textContent).toBe(partial)
  click('重新生成')
  advance()
  expect(log().getAllByText('建议如何排查？')).toHaveLength(1)
  const source = log()
    .getByText(/成员手册/)
    .closest('summary')!
  fireEvent.click(source)
  expect(source.closest('details')?.open).toBe(true)
  expect(log().getByText(/项目成员从关联的团队同步/)).toBeTruthy()
  click('模拟设置')
  fireEvent.click(screen.getByRole('switch'))
  input('请代拟一封回复')
  click('发送')
  advance()
  expect(log().getByRole('alert').textContent).toBe('读取预案失败')
  expect(screen.getByRole<HTMLInputElement>('switch').checked).toBe(false)
  click('重试')
  advance()
  expect(log().queryByRole('alert')).toBeNull()
  expect(log().getAllByText('请代拟一封回复')).toHaveLength(1)
  expect(log().getByText('回复草稿')).toBeTruthy()
  expect(log().getAllByText(/成员手册/)).toHaveLength(2)
})

it('retains decisions by ticket and only updates local assignment after approval', async () => {
  render(demo(true))
  click('Transfer ticket')
  advance()
  click('Reject')
  expect(log().getByRole('alert').textContent).toMatch(/reason/)
  fireEvent.change(log().getByRole('textbox'), { target: { value: 'Wait for logs' } })
  await act(async () => {
    click('Reject')
  })
  expect(log().getByText('Wait for logs')).toBeTruthy()
  expect(screen.queryByRole('log', { name: /Data services/ })).toBeNull()
  click('Transfer ticket')
  advance()
  await act(async () => {
    click('Approve')
  })
  expect(screen.getByRole('log', { name: /Data services/ })).toBeTruthy()
  click(/^T-401/)
  expect(log().queryByText('Approved')).toBeNull()
  click(/^T-404/)
  expect(log().getByText('Approved')).toBeTruthy()
  expect(log().getByText('Rejected')).toBeTruthy()
  expect(log().queryByRole('button', { name: 'Approve' })).toBeNull()
})

it('clears the local producer when unmounted mid-stream', () => {
  const view = render(demo())
  const count = vi.getTimerCount()
  click('起草客户回复')
  expect(vi.getTimerCount()).toBeGreaterThan(count)
  view.unmount()
  expect(vi.getTimerCount()).toBe(count)
})

it('keeps a half-written bold run readable after an early stop', () => {
  render(demo())
  click('建议如何排查？')
  advance(130)
  click('停止生成')
  const answer = screen.getByRole('log').querySelector('.au-md')
  expect(answer?.textContent).toBe('先看任')
  expect(answer?.querySelector('strong')?.textContent).toBe('任')
  expect(log().getByText('已停止生成')).toBeTruthy()
  expect(answer?.getAttribute('aria-busy')).toBeNull()
  advance()
  expect(answer?.textContent).toBe('先看任')
})
