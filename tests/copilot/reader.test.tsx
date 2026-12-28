import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import {
  readChatStream as installedReader,
  useChatStream,
  type ChatStreamConnection,
} from '@loie-ui/react'
import { connectReply, readChatStream } from '../../site/read-chat-stream'

afterEach(cleanup)
const first = '{"type":"delta","sequence":1,"text":"萤🌿"}'
const last = '{"type":"done","sequence":1}'
const newline = 'application/x-ndjson'
const sse = 'text/event-stream'

async function read(text: string | Uint8Array, mime = newline, status = 200, split = true) {
  const bytes = typeof text === 'string' ? new TextEncoder().encode(text) : text
  const body = new ReadableStream<Uint8Array>({
    start(control) {
      if (split) for (const value of bytes) control.enqueue(Uint8Array.of(value))
      else control.enqueue(bytes)
      control.close()
    },
  })
  const response = new Response(body, { status, headers: { 'Content-Type': mime + '; charset=utf-8' } })
  const { result, unmount } = renderHook(useChatStream)
  await act(async () => {
    let work: Promise<void> | undefined
    result.current.start({
      messageId: 'thread',
      connect: (stream) => (work = readChatStream(response, stream)),
    })
    await work
  })
  expect(body.locked).toBe(false)
  const answer = result.current.snapshot
  unmount()
  return answer
}

it('decodes a UTF-8 code point split across one-byte chunks and deduplicates NDJSON replays', async () => {
  const snapshot = await read(first + '\r\n' + first + '\n' + last)
  expect(snapshot).toEqual({ messageId: 'thread', phase: 'done', content: '萤🌿', sequence: 1 })
})

it('accepts split SSE multi-line data, BOM, CRLF, heartbeats and CR-only line endings', async () => {
  const parts = [
    '\ufeff: keepalive',
    'id: 838',
    'retry: 1',
    'event: message',
    'data: {"type":"delta",',
    'data: "sequence":1,"text":"萤🌿"}',
    '',
    'data:' + last,
    '',
    '',
  ]
  for (const end of ['\r\n', '\n', '\r']) {
    expect(await read(parts.join(end), sse)).toMatchObject({
      phase: 'done',
      content: '萤🌿',
      sequence: 1,
    })
  }
})

it('never treats connection EOF, an incomplete SSE event or a gap as success', async () => {
  for (const [text, mime, error] of [
    [first, newline, 'connection'],
    ['data: ' + first + '\n\ndata: ' + last + '\n', sse, 'connection'],
    [first + '\n' + last.replace(':1', ':2'), newline, 'gap'],
  ]) {
    expect(await read(text, mime)).toMatchObject({
      phase: 'interrupted',
      content: '萤🌿',
      sequence: 1,
      error,
    })
  }
})

it('rejects malformed, unbounded and non-chat data before exposing it to React', async () => {
  const huge = 'x'.repeat(66000)
  for (const [text, mime] of [
    ['not JSON', newline],
    ['{"type":"tool","sequence":1,"id":"secret"}', newline],
    [first + '\n' + last, 'text/html'],
    ['data: [DONE]\n\n', sse],
  ]) {
    expect(await read(text, mime)).toMatchObject({ phase: 'failed', error: 'invalid', content: '' })
  }
  expect(await read(new Uint8Array([0xff]))).toMatchObject({ phase: 'failed', error: 'invalid' })
  expect(await read('private message', newline, 403)).toMatchObject({
    phase: 'failed',
    error: 'connection',
    content: '',
  })
  expect(await read(huge, newline, 200, false)).toMatchObject({ phase: 'failed', error: 'limit' })
  expect(
    await read(
      'data: ' + huge.slice(0, 33000) + '\ndata: ' + huge.slice(33000) + '\n\n',
      sse,
      200,
      false,
    ),
  ).toMatchObject({ phase: 'failed', error: 'limit' })
})

it('user stop and terminal receipt each cancel a still-open upstream reader exactly once', async () => {
  for (const complete of [false, true]) {
    const cancel = vi.fn()
    const source = new ReadableStream({
      start(control) {
        if (complete) control.enqueue(new TextEncoder().encode(first + '\n' + last + '\n'))
      },
      cancel,
    })
    const response = new Response(source, { headers: { 'Content-Type': newline } })
    const { result, unmount } = renderHook(useChatStream)
    await act(async () => {
      let work: Promise<void> | undefined
      result.current.start({
        messageId: 'live',
        connect: (stream) => (work = readChatStream(response, stream)),
      })
      if (!complete) result.current.stop()
      await work
    })
    expect(result.current.snapshot?.phase).toBe(complete ? 'done' : 'stopped')
    expect(source.locked).toBe(false)
    expect(cancel).toHaveBeenCalledOnce()
    unmount()
  }
})

it('dispatches a final CR-only SSE blank line without waiting for a heartbeat or EOF', async () => {
  const cancel = vi.fn()
  const source = new ReadableStream<Uint8Array>({
    start(control) {
      const encoder = new TextEncoder()
      for (const part of ['data: ' + first + '\r', '\n\r', '\ndata: ' + last + '\r', '\r'])
        control.enqueue(encoder.encode(part))
    },
    cancel,
  })
  const response = new Response(source, { headers: { 'Content-Type': sse } })
  const { result, unmount } = renderHook(useChatStream)
  let work: Promise<void> | undefined
  try {
    await act(async () => {
      result.current.start({
        messageId: 'live',
        connect: (stream) => (work = readChatStream(response, stream)),
      })
    })
    expect(result.current.snapshot).toMatchObject({ phase: 'done', sequence: 1, content: '萤🌿' })
    expect(source.locked).toBe(false)
    expect(cancel).toHaveBeenCalledOnce()
  } finally {
    unmount()
    await work
  }
})

function listener(controller = new AbortController()) {
  return {
    messageId: 'test',
    after: 0,
    signal: controller.signal,
    push: vi.fn(),
    finish: vi.fn(),
    fail: vi.fn(),
  } satisfies ChatStreamConnection
}

it('connects the existing host request directly to the public reader', async () => {
  expect(installedReader).toBe(readChatStream)
  const state = listener()
  const request = vi.fn(
    async () => new Response(first + '\n' + last, { headers: { 'Content-Type': newline } }),
  )
  await connectReply(request)('原问题', state)
  expect(request).toHaveBeenCalledExactlyOnceWith('原问题', state.signal)
  expect(state.push).toHaveBeenCalledExactlyOnceWith(1, '萤🌿')
  expect(state.finish).toHaveBeenCalledExactlyOnceWith(1)
  expect(state.fail).not.toHaveBeenCalled()
})

it('handles missing and owned bodies without disturbing someone else’s reader', async () => {
  const response = new Response(first)
  const owner = response.body!.getReader()
  const state = listener()
  await installedReader(response, state)
  expect(state.fail).toHaveBeenCalledExactlyOnceWith('connection')
  expect(response.body!.locked).toBe(true)
  expect(new TextDecoder().decode((await owner.read()).value)).toBe(first)
  owner.releaseLock()
  await installedReader(response, state)
  await installedReader(new Response(null), state)
  expect(state.fail).toHaveBeenCalledTimes(3)
  expect(state.finish).not.toHaveBeenCalled()
})

it('does not finish an invalid packet even when a consumer records errors without aborting', async () => {
  for (const invalid of [
    first.replace(':1', ':0'),
    first.replace('萤🌿', ''),
    'x'.repeat(65537),
    '{bad}',
  ]) {
    const state = listener()
    const response = new Response(invalid + '\n' + first + '\n' + last + '\n', {
      headers: { 'Content-Type': newline },
    })
    await installedReader(response, state)
    expect(state.fail).toHaveBeenCalledOnce()
    expect(state.finish).not.toHaveBeenCalled()
    expect(state.push).not.toHaveBeenCalled()
    expect(response.body!.locked).toBe(false)
  }
})

it('preserves a code point spanning a decoder slice and accepts a large multi-frame response', async () => {
  const prefix = first.indexOf('萤')
  const text = 'x'.repeat(16383 - prefix) + '萤🌿'
  const packet = first.replace('萤🌿', text)
  const result = await read(
    Array.from({ length: 5 }, (_, i) => packet.replace(':1', ':' + (i + 1))).join('\n') +
      '\n' +
      last.replace(':1', ':5'),
    newline,
    200,
    false,
  )
  expect(result).toMatchObject({ phase: 'done', sequence: 5 })
  expect(result?.content === text.repeat(5)).toBe(true)
})

it('cancels an already stopped response and releases a failed transport without reporting success', async () => {
  const cancel = vi.fn().mockRejectedValue(new Error('source disconnected'))
  const stopped = new AbortController()
  stopped.abort()
  const response = new Response(new ReadableStream({ cancel }))
  const state = listener(stopped)
  await installedReader(response, state)
  expect(response.body!.locked).toBe(false)
  expect(cancel).toHaveBeenCalledOnce()
  expect(state.fail).not.toHaveBeenCalled()
  const source = new ReadableStream({
    start(c) {
      c.error(new Error('lost'))
    },
  })
  const current = listener()
  await installedReader(new Response(source, { headers: { 'content-type': newline } }), current)
  expect(current.fail).toHaveBeenCalledExactlyOnceWith('connection')
  expect(source.locked).toBe(false)
})

it('keeps completed frames before malformed UTF-8 independently of chunk boundaries', async () => {
  const enc = new TextEncoder()
  for (const mime of [sse, newline]) {
    for (const end of ['\n', '\r', '\r\n']) {
      const frame = (raw: string) => (mime === sse ? 'data: ' + raw + end + end : raw + end)
      for (const completed of [true, false]) {
        const packet = enc.encode(frame(first) + (completed ? frame(last) : ''))
        for (const suffix of [[255], [240, 159], [237, 160, 128, 10]]) {
          const bytes = Uint8Array.from([...packet, ...suffix])
          const split = await read(bytes, mime, 200, true)
          const joined = await read(bytes, mime, 200, false)
          expect(joined).toEqual(split)
          expect(joined).toMatchObject({
            phase: completed ? 'done' : 'failed',
            content: '萤🌿',
            sequence: 1,
            ...(!completed && { error: 'invalid' }),
          })
        }
      }
    }
  }
})
