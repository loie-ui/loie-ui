import { StrictMode } from 'react'
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useChatStream, type ChatStreamSnapshot, type ChatStreamConnection } from '@loie-ui/react'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function setup() {
  const { result, unmount } = renderHook(useChatStream, { wrapper: StrictMode })
  const readers: ChatStreamConnection[] = []
  const dispose = vi.fn()
  const onChange = vi.fn()
  const connect = vi.fn((reader: ChatStreamConnection) => {
    readers.push(reader)
    return dispose
  })
  function start(messageId: string, resume?: ChatStreamSnapshot, maxLength?: number) {
    let accepted = false
    act(() => {
      accepted = result.current.start({ messageId, resume, connect, onChange, maxLength })
    })
    return accepted
  }
  return { result, start, readers, connect, onChange, dispose, unmount }
}

it('coalesces 10,000 deltas per paint and flushes the last one before terminal cleanup', () => {
  const { start, result, readers, onChange, dispose } = setup()
  expect(start('a')).toBe(true)
  expect(start('b')).toBe(false)
  const [a] = readers
  act(() => {
    for (let i = 1; i <= 10000; ++i) a.push(i, '萤')
  })
  expect(onChange).toHaveBeenCalledTimes(1)
  act(() => {
    vi.advanceTimersByTime(32)
  })
  expect(result.current.snapshot?.content).toBe('萤'.repeat(10000))
  expect(onChange).toHaveBeenCalledTimes(2)
  act(() => {
    a.push(10001, '收尾')
    a.finish(10001)
    a.finish(10001)
    a.fail()
    vi.advanceTimersByTime(100)
  })
  expect(onChange).toHaveBeenCalledTimes(3)
  expect(result.current.snapshot).toMatchObject({ sequence: 10001, phase: 'done' })
  expect(result.current.snapshot?.content.endsWith('萤收尾')).toBe(true)
  expect(a.signal.aborted).toBe(true)
  expect(dispose).toHaveBeenCalledOnce()
})

it('resumes a gap under the same message ID, ignores replay and quarantines the old reader', () => {
  const { start, readers, result, dispose } = setup()
  start('A')
  const [first] = readers
  act(() => {
    first.push(1, '第一步')
    first.push(3, '不能跳过第二步')
  })
  const resume = result.current.snapshot!
  expect(resume).toEqual({
    phase: 'interrupted',
    sequence: 1,
    messageId: 'A',
    error: 'gap',
    content: '第一步',
  })
  expect(start('B', resume)).toBe(false)
  expect(start('A', { ...resume, phase: 'done' })).toBe(false)
  expect(start('A', { ...resume, sequence: -1 })).toBe(false)
  expect(start('A', resume, 2)).toBe(false)
  expect(start('A', resume)).toBe(true)
  const second = readers[1]
  expect(second.after).toBe(1)
  act(() => {
    first.push(2, 'late')
    first.finish(2)
    first.fail()
    second.push(1, '第一步')
    second.push(2, '第二步')
    second.push(2, '第二步')
    second.finish(2)
  })
  expect(result.current.snapshot).toEqual({
    phase: 'done',
    sequence: 2,
    messageId: 'A',
    content: '第一步第二步',
  })
  expect(dispose).toHaveBeenCalledTimes(2)
})

it('stops immediately, never publishes after unmount, and disposes pending animation callbacks', () => {
  const { start, readers, result, onChange, dispose, unmount } = setup()
  start('one')
  act(() => {
    readers[0].push(1, 'still here')
    result.current.stop()
    result.current.stop()
  })
  expect(result.current.snapshot).toMatchObject({ phase: 'stopped', content: 'still here' })
  start('two')
  act(() => {
    readers[0].push(2, 'cross-thread')
    readers[1].push(1, 'canceled')
    result.current.reset()
  })
  expect(result.current.snapshot).toBeNull()
  start('three')
  const before = onChange.mock.calls.length
  act(() => readers[2].push(1, 'hidden'))
  const staleStart = result.current.start
  unmount()
  readers[2].push(2, 'stale')
  readers[2].fail()
  vi.runAllTimers()
  expect(staleStart({ messageId: 'four', connect: vi.fn() })).toBe(false)
  expect(readers.every((reader) => reader.signal.aborted)).toBe(true)
  expect(dispose).toHaveBeenCalledTimes(3)
  expect(onChange).toHaveBeenCalledTimes(before)
  expect(vi.getTimerCount()).toBe(0)
})

it('rejects malformed packets and overruns without displaying unconfirmed text', () => {
  const { start, readers, result } = setup()
  expect(start('   ')).toBe(false)
  expect(start('A', undefined, Infinity)).toBe(false)
  expect(start('A', undefined, 3)).toBe(true)
  act(() => {
    readers[0].push(1, '好')
    readers[0].push(2, '123')
  })
  expect(result.current.snapshot).toMatchObject({ phase: 'failed', error: 'limit', content: '好' })
  for (const invalid of [0, -1, 1.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    start('B')
    act(() => readers.at(-1)!.push(invalid, 'untrusted'))
    expect(result.current.snapshot).toMatchObject({ phase: 'failed', error: 'invalid', content: '' })
  }
  start('C')
  act(() => readers.at(-1)!.finish(3))
  expect(result.current.snapshot).toMatchObject({ phase: 'failed', error: 'gap' })
  start('D')
  act(() => {
    readers.at(-1)!.push(1, 'ok')
    readers.at(-1)!.finish(2)
  })
  expect(result.current.snapshot).toMatchObject({ phase: 'interrupted', error: 'gap' })
})

it('treats EOF without a final sequence as a disconnect and never emits private exceptions', async () => {
  const { result } = setup()
  await act(async () => {
    result.current.start({
      messageId: 'a',
      connect: async ({ push }) => {
        push(1, 'partial')
      },
    })
  })
  expect(result.current.snapshot).toMatchObject({
    phase: 'interrupted',
    error: 'connection',
    content: 'partial',
  })
  for (const connect of [
    () => {
      throw Error('secret')
    },
    () => Promise.reject(Error('secret')),
  ]) {
    await act(async () => {
      result.current.start({ messageId: 'b', connect })
    })
    expect(result.current.snapshot).toEqual({
      messageId: 'b',
      content: '',
      sequence: 0,
      phase: 'failed',
      error: 'connection',
    })
  }
  const cleanup = vi.fn()
  act(() => {
    result.current.start({
      messageId: 'c',
      connect: ({ push, finish }) => {
        push(1, 'done')
        finish(1)
        return cleanup
      },
    })
  })
  expect(result.current.snapshot?.phase).toBe('done')
  expect(cleanup).toHaveBeenCalledOnce()
})

it('keeps a late async rejection out of the next successful session', async () => {
  const { result, start, readers } = setup()
  let reject!: (e: Error) => void
  act(() => {
    result.current.start({
      messageId: 'old',
      connect: () =>
        new Promise<void>((_, fail) => {
          reject = fail
        }),
    })
    result.current.stop()
  })
  start('new')
  await act(async () => {
    reject(Error('secret'))
    readers[0].push(1, 'clean')
    readers[0].finish(1)
  })
  expect(result.current.snapshot).toMatchObject({ messageId: 'new', phase: 'done', content: 'clean' })
})
