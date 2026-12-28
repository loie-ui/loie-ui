import type { ChatStreamConnection } from './chat-stream'

const frameLimit = 64 * 1024

/**
 * Feed one response into the current useChatStream connection. Accepts NDJSON
 * lines or SSE data events containing {type:'delta', sequence, text} and a
 * terminal {type:'done', sequence}. The host owns fetch, credentials and retry.
 * This reader releases its own response body on completion, failure and stop.
 */
export async function readChatStream(response: Response, stream: ChatStreamConnection) {
  const { signal } = stream
  const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  const sse = mime === 'text/event-stream'
  const body = response.body
  if (!body || body.locked || response.bodyUsed) {
    if (!signal.aborted) stream.fail('connection')
    return
  }
  const reader = body.getReader()
  let cancel: Promise<void> | undefined
  function abort() {
    cancel ??= reader.cancel().catch(() => undefined)
  }
  signal.addEventListener('abort', abort, { once: true })
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let pending = ''
  let skipLF = false
  let data = ''
  let ended = false

  // A custom connection may record a failure without aborting immediately.
  // No later frame in this chunk can turn that failure into a completion.
  function fail(reason: 'connection' | 'invalid' | 'limit') {
    ended = true
    stream.fail(reason)
  }

  function frame(raw: string) {
    if (!raw.trim()) return
    const event: unknown = JSON.parse(raw)
    if (
      !event ||
      typeof event !== 'object' ||
      !('type' in event) ||
      !('sequence' in event) ||
      typeof event.sequence !== 'number' ||
      !Number.isSafeInteger(event.sequence) ||
      event.sequence < 1
    ) {
      fail('invalid')
      return
    }
    if (
      event.type === 'delta' &&
      'text' in event &&
      typeof event.text === 'string' &&
      event.text.length > 0
    ) {
      stream.push(event.sequence, event.text)
    } else if (event.type === 'done') {
      ended = true
      stream.finish(event.sequence)
    } else fail('invalid')
  }

  function line(raw: string) {
    if (raw.length > frameLimit) return fail('limit')
    if (!sse) return frame(raw)
    if (raw === '') {
      frame(data)
      data = ''
    } else if (raw === 'data' || raw.startsWith('data:')) {
      const part = raw.slice(5).replace(/^ /, '')
      if (data.length + part.length + 1 > frameLimit) return fail('limit')
      data += part + '\n'
    }
    // Comments, event IDs, and retry intervals have no authority over the
    // application cursor or reconnection policy.
  }

  function consume(bytes?: Uint8Array) {
    if (!bytes) {
      pending += decoder.decode()
      // NDJSON permits an unterminated last record. SSE requires a blank line.
      if (!sse && pending) line(pending)
      return
    }
    // A malformed byte must not invalidate earlier complete records in the
    // same network read. CR and LF cannot be part of a multibyte UTF-8 unit.
    // Include the delimiter in the decode to catch a truncated code point.
    let start = 0
    for (let i = 0; i < bytes.length; i++) {
      const byte = bytes[i]
      const paired = skipLF && byte === 10
      skipLF = byte === 13
      if (byte !== 10 && byte !== 13) continue
      if (!paired) {
        const part = decoder.decode(bytes.subarray(start, i + 1), { stream: true })
        line(pending + part.slice(0, -1))
        if (ended || signal.aborted) return
        pending = ''
      }
      start = i + 1
    }
    if (start < bytes.length) {
      pending += decoder.decode(bytes.subarray(start), { stream: true })
      if (pending.length > frameLimit) fail('limit')
    }
  }

  try {
    if (signal.aborted) return
    if (!response.ok) return fail('connection')
    if (!sse && mime !== 'application/x-ndjson' && mime !== 'application/ndjson') return fail('invalid')
    while (!signal.aborted && !ended) {
      let part: ReadableStreamReadResult<Uint8Array>
      try {
        part = await reader.read()
      } catch {
        if (!signal.aborted) fail('connection')
        return
      }
      if (signal.aborted) return
      try {
        if (part.done) consume()
        else {
          // Bound temporary decoded strings even for a single large read.
          const bytes = part.value
          for (let start = 0; start < bytes.length; start += 16384) {
            consume(bytes.subarray(start, start + 16384))
            if (ended || signal.aborted) return
          }
        }
      } catch {
        if (!ended && !signal.aborted) fail('invalid')
        return
      }
      if (part.done) break
    }
    if (!ended && !signal.aborted) fail('connection')
  } finally {
    signal.removeEventListener('abort', abort)
    abort()
    reader.releaseLock()
  }
}
