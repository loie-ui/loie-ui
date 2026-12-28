import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export type ChatStreamPhase = 'streaming' | 'stopped' | 'interrupted' | 'failed' | 'done'
export type ChatStreamError = 'connection' | 'gap' | 'invalid' | 'limit'

export interface ChatStreamSnapshot {
  /** Stable across reconnections. Generate a new ID for a new answer. */
  readonly messageId: string
  /** Last contiguous packet, starting at 1. Zero means nothing received. */
  readonly sequence: number
  readonly content: string
  readonly phase: ChatStreamPhase
  readonly error?: ChatStreamError
}

export interface ChatStreamConnection {
  readonly messageId: string
  /** Resume strictly after this sequence, in the same message. */
  readonly after: number
  readonly signal: AbortSignal
  /** Deliver a nonempty text delta. Replays are ignored. */
  push(sequence: number, text: string): void
  /** Confirm the last packet number from the service, including on resume. */
  finish(lastSequence: number): void
  /** Transport failed or ended without a completion frame. Malformed input cannot resume. */
  fail(reason?: 'connection' | 'invalid' | 'limit'): void
}

export interface ChatStreamRequest {
  messageId: string
  /** A checkpoint from an interrupted stream with the same message ID. */
  resume?: ChatStreamSnapshot
  /** Optional per-answer budget, in UTF-16 code units. */
  maxLength?: number
  /**
   * Callback-based transports can return a disposer. An async reader must call
   * finish before it resolves. Always pass signal to your network client.
   */
  connect(connection: ChatStreamConnection): void | (() => void) | Promise<void>
  /** Coalesced while streaming. Terminal states flush immediately. */
  onChange?(snapshot: ChatStreamSnapshot): void
}

const useDOMEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
type Attempt = { stop: (silent?: boolean) => void }

function checkpointValid({ messageId, resume, maxLength }: ChatStreamRequest) {
  if (typeof messageId !== 'string' || !messageId.trim()) return false
  if (maxLength !== undefined && (!Number.isSafeInteger(maxLength) || maxLength < 1)) return false
  if (!resume) return true
  return (
    resume.phase === 'interrupted' &&
    resume.messageId === messageId &&
    typeof resume.content === 'string' &&
    (!maxLength || resume.content.length <= maxLength) &&
    Number.isSafeInteger(resume.sequence) &&
    resume.sequence > 0 &&
    resume.sequence <= resume.content.length
  )
}

// One owner per conversation pane. Scope callbacks to an attempt, not a message
// ID: a reconnect reuses the ID and the previous reader can still deliver data.
export function useChatStream() {
  const [snapshot, setSnapshot] = useState<ChatStreamSnapshot | null>(null)
  const active = useRef<Attempt | null>(null)
  const mounted = useRef(false)
  useDOMEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      active.current?.stop(true)
    }
  }, [])

  const stop = useCallback(() => active.current?.stop(), [])
  const reset = useCallback(() => {
    active.current?.stop(true)
    if (mounted.current) setSnapshot(null)
  }, [])
  const start = useCallback((request: ChatStreamRequest): boolean => {
    if (!mounted.current || active.current || !checkpointValid(request)) return false
    const { messageId, resume, maxLength, connect, onChange } = request
    const controller = new AbortController()
    let sequence = resume?.sequence ?? 0
    let content = resume?.content ?? ''
    let scheduled: (() => void) | undefined
    let dispose: (() => void) | undefined
    const attempt: Attempt = { stop: (silent) => close('stopped', undefined, silent) }
    const current = () => active.current === attempt
    const publish = (phase: ChatStreamPhase, error?: ChatStreamError) => {
      const next = { messageId, sequence, content, phase, ...(error && { error }) }
      setSnapshot(next)
      onChange?.(next)
    }

    function close(phase: ChatStreamPhase, error?: ChatStreamError, silent = false) {
      if (!current()) return
      active.current = null
      scheduled?.()
      try {
        if (!silent) publish(phase, error)
      } finally {
        controller.abort()
        dispose?.()
      }
    }
    function interrupt(error: 'connection' | 'gap') {
      close(sequence ? 'interrupted' : 'failed', error)
    }
    function flush() {
      scheduled = undefined
      if (current()) publish('streaming')
    }

    const connection: ChatStreamConnection = {
      messageId,
      after: sequence,
      signal: controller.signal,
      push(next, text) {
        if (!current()) return
        if (!Number.isSafeInteger(next) || next < 1) return close('failed', 'invalid')
        if (next <= sequence) return
        if (next !== sequence + 1) return interrupt('gap')
        if (typeof text !== 'string' || !text) return close('failed', 'invalid')
        if (maxLength !== undefined && text.length > maxLength - content.length)
          return close('failed', 'limit')
        sequence = next
        content += text
        if (scheduled) return
        if (typeof requestAnimationFrame === 'function') {
          const id = requestAnimationFrame(flush)
          scheduled = () => cancelAnimationFrame(id)
        } else {
          const id = setTimeout(flush, 16)
          scheduled = () => clearTimeout(id)
        }
      },
      finish(last) {
        if (!current()) return
        if (!Number.isSafeInteger(last) || last < 1 || last < sequence) return close('failed', 'invalid')
        if (last !== sequence) return interrupt('gap')
        close('done')
      },
      fail: (reason) => {
        if (reason === 'invalid' || reason === 'limit') close('failed', reason)
        else interrupt('connection')
      },
    }

    active.current = attempt
    try {
      publish('streaming')
      if (!current()) return true
      const result = connect(connection)
      if (typeof result === 'function') {
        // Synchronous transports may finish before handing back the cleanup.
        if (current()) dispose = result
        else result()
      } else if (result) {
        // A clean EOF is not proof that every packet made it through.
        void result.then(
          () => connection.fail(),
          () => connection.fail(),
        )
      }
    } catch {
      if (current()) connection.fail()
    }
    return true
  }, [])
  return { snapshot, start, stop, reset }
}
