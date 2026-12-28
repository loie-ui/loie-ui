import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ThemeProvider, type ChatStreamConnection } from '@loie-ui/react'
import { StreamAndChoose } from '../../site/stream-and-choose'

afterEach(cleanup)
const field = () => screen.getByRole<HTMLTextAreaElement>('textbox')
const button = (name: string) => screen.getByRole('button', { name })
const type = (value: string) => fireEvent.change(field(), { target: { value } })
function send(value: string) {
  type(value)
  fireEvent.click(button('发送'))
}
function fixture() {
  const sessions: ChatStreamConnection[] = []
  const choose = vi.fn(async (_id: string, _value: string, _signal: AbortSignal) => true)
  const connect = vi.fn((_text: string, link: ChatStreamConnection) => {
    sessions.push(link)
  })
  let n = 0
  const view = (id?: string, en = false) => (
    <StrictMode>
      <ThemeProvider locale={en ? 'en-US' : 'zh-CN'} theme={en ? 'neutral' : 'clover'}>
        <StreamAndChoose
          nextId={() => String(++n)}
          connect={connect}
          choose={choose}
          offer={
            id
              ? { messageId: id, options: [{ value: 'action-' + id, label: 'Select ' + id }] }
              : undefined
          }
        />
      </ThemeProvider>
    </StrictMode>
  )
  const ui = render(view())
  const finish = (pos: number, text: string) =>
    act(() => {
      sessions[pos].push(1, text)
      sessions[pos].finish(1)
    })
  return { sessions, choose, connect, view, ui, finish }
}

it('never offers or submits a previous answer’s choices against a new reply', async () => {
  const { view, ui, finish, choose } = fixture()
  send('first')
  finish(0, 'alpha')
  ui.rerender(view('1'))
  expect(button('Select 1')).toBeTruthy()
  send('second')
  finish(1, 'beta')
  expect(screen.queryByText('Select 1')).toBeNull()
  expect(choose).not.toHaveBeenCalled()
  ui.rerender(view('2'))
  await act(async () => {
    fireEvent.click(button('Select 2'))
  })
  expect(choose).toHaveBeenCalledExactlyOnceWith('2', 'action-2', expect.any(AbortSignal))
  ui.rerender(view('2', true))
  expect(screen.queryByRole('button', { name: 'Select 2' })).toBeNull()
  expect(screen.getByText('beta')).toBeTruthy()
})

it('retains the question on a synchronous failure and retries without overwriting the next draft', () => {
  const { connect, sessions, finish } = fixture()
  connect.mockImplementationOnce((_text, stream) => stream.fail())
  send('where is my receipt?')
  expect(screen.getByText('where is my receipt?')).toBeTruthy()
  expect(screen.getByRole('status').textContent).toMatch(/没有收到回复/)
  type('new draft')
  fireEvent.click(button('重新提问'))
  expect(connect.mock.calls.map(([q, s]) => [q, s.messageId])).toEqual([
    ['where is my receipt?', '1'],
    ['where is my receipt?', '2'],
  ])
  expect(sessions).toHaveLength(1)
  finish(0, 'found it')
  expect(field().value).toBe('new draft')
  expect(screen.getByText('found it')).toBeTruthy()
})

it('retains the partial response and draft while switching themes and stopping the connection', () => {
  const { sessions, ui, view } = fixture()
  send('help')
  const stream = sessions[0]
  act(() => {
    stream.push(1, 'received part.')
  })
  const before = field()
  type('next draft')
  ui.rerender(view('1', true))
  expect(field()).toBe(before)
  fireEvent.click(button('Stop generation'))
  expect(stream.signal.aborted).toBe(true)
  act(() => {
    stream.push(2, 'late part')
    stream.finish(2)
  })
  expect(screen.getByText('received part.')).toBeTruthy()
  expect(screen.queryByText(/late part/)).toBeNull()
  expect(screen.queryByText('Select 1')).toBeNull()
  expect(field().value).toBe('next draft')
})

it('keeps a rejected choice retryable, suppresses double submission and aborts a pending attempt on exit', async () => {
  const { choose, finish, ui, view } = fixture()
  send('which way')
  finish(0, 'answer')
  ui.rerender(view('1'))
  choose.mockResolvedValueOnce(false)
  await act(async () => {
    fireEvent.click(button('Select 1'))
  })
  const retry = button('Select 1')
  let done!: (ok: boolean) => void
  choose.mockImplementationOnce(
    () =>
      new Promise<boolean>((resolve) => {
        done = resolve
      }),
  )
  fireEvent.click(retry)
  fireEvent.click(retry)
  expect(choose).toHaveBeenCalledTimes(2)
  expect(field().disabled).toBe(true)
  const signal = choose.mock.calls[1][2]
  ui.unmount()
  expect(signal.aborted).toBe(true)
  await act(async () => {
    done(true)
  })
})

it('rejects an accidental truthy response body without a confirmed action', async () => {
  const { choose, finish, ui, view } = fixture()
  send('approve')
  finish(0, 'ready')
  ui.rerender(view('1'))
  // A JavaScript adapter can accidentally pass a raw response as a boolean.
  choose.mockResolvedValueOnce({ receipt: '' } as unknown as boolean)
  await act(async () => {
    fireEvent.click(button('Select 1'))
  })
  expect(button('Select 1').hasAttribute('disabled')).toBe(false)
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(choose).toHaveBeenCalledTimes(1)
  await act(async () => {
    fireEvent.click(button('Select 1'))
  })
  expect(choose).toHaveBeenCalledTimes(2)
  expect(screen.queryByRole('button', { name: 'Select 1' })).toBeNull()
})

it('reveals a synchronous choice failure and retries only the selected value after an explicit click', async () => {
  const { view, ui, finish, choose } = fixture()
  send('help')
  expect(screen.getByRole('status').textContent).toContain('等待首段')
  finish(0, 'abc')
  ui.rerender(view('1'))
  type('next')
  choose.mockImplementationOnce(() => {
    throw new Error('transport failed')
  })
  await act(async () => {
    fireEvent.click(button('Select 1'))
  })
  expect(choose).toHaveBeenCalledOnce()
  expect(screen.getByRole('alert').textContent).toContain('还没收到确认')
  expect(button('Select 1').getAttribute('aria-pressed')).toBe('true')
  await act(async () => {
    fireEvent.click(button('重试所选项'))
  })
  expect(choose.mock.calls.map(([id, value]) => [id, value])).toEqual([
    ['1', 'action-1'],
    ['1', 'action-1'],
  ])
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.queryByText('已回答')).toBeTruthy()
  expect(field().value).toBe('next')
})

it('drops the retry action when the host no longer offers that choice', async () => {
  const { view, ui, finish, choose } = fixture()
  send('which')
  finish(0, 'test')
  ui.rerender(view('1'))
  choose.mockResolvedValueOnce(false)
  await act(async () => {
    fireEvent.click(button('Select 1'))
  })
  expect(button('重试所选项')).toBeTruthy()
  ui.rerender(view('other'))
  expect(screen.queryByText('重试所选项')).toBeNull()
  expect(choose).toHaveBeenCalledOnce()
})
