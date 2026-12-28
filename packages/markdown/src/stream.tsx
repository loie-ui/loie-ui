import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChatBubble, useMediaQuery } from '@loie-ui/react'
import { Body, type MarkdownProps } from './markdown.js'

export interface TypewriterOptions {
  /** The producer is still delivering chunks. Set false to drain the visible backlog. */
  streaming?: boolean
  /** Freeze the displayed text without discarding incoming chunks. */
  paused?: boolean
  /** Skip the typing effect without completing or aborting the producer. */
  instant?: boolean
  /** Approximate graphemes per second, 1–300. Defaults to 48. */
  speed?: number
  /** Change when starting a new answer or replaying a response. */
  messageId?: string | number
  /** Typing has drained. Does not signal transport success. Static messages never fire it. */
  onComplete?: () => void
}
export interface TypewriterState {
  text: string
  isTyping: boolean
}
export interface StreamingMarkdownProps extends TypewriterOptions, MarkdownProps {
  /** The producer stopped early. Keep partial Markdown readable after playback drains. */
  incomplete?: boolean
}
export interface AIMessageProps extends StreamingMarkdownProps {
  role?: 'assistant' | 'user'
  name?: ReactNode
  avatar?: ReactNode
  footer?: ReactNode
}
const segmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined
function stablePrefix(source: string) {
  if (!source) return ''
  // The last grapheme may still receive a combining mark, surrogate or ZWJ.
  // At most one cluster of display latency for an ordinary stream.
  const text = /[\uD800-\uDBFF]$/.test(source) ? source.slice(0, -1) : source
  if (!text) return ''
  const cluster = segmenter?.segment(text).containing(text.length - 1)
  if (cluster) return text.slice(0, cluster.index)
  // Older engines display whole chunks. Keep recent combining and joined
  // emoji sequences together instead of withholding a whole CJK paragraph.
  return text.replace(
    /(?:[^\p{M}\u200d][\p{M}\p{Emoji_Modifier}]*\u200d)*[^\p{M}\u200d]?[\p{M}\p{Emoji_Modifier}]*$/u,
    '',
  )
}
function advance(text: string, target: string, step: number) {
  const rest = target.slice(text.length)
  if (!rest || rest.length <= step || !segmenter) return target
  let n = 0,
    end = 0
  for (const g of segmenter.segment(rest)) {
    end = g.index + g.segment.length
    if (++n >= step) break
  }
  return text + rest.slice(0, end)
}
export function useTypewriter(
  content: string,
  {
    streaming = false,
    paused = false,
    instant = false,
    speed = 48,
    messageId,
    onComplete,
  }: TypewriterOptions = {},
): TypewriterState {
  const reduce = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [frame, setFrame] = useState(() => ({
    id: messageId,
    text: streaming ? '' : content,
    active: streaming,
  }))
  const same = frame.id === messageId && content.startsWith(frame.text)
  const active = streaming || (same && frame.active)
  const prefix = streaming ? stablePrefix(content) : content
  // An interruption flushes even the last cluster. Keep that visible while
  // reconnecting to this answer and buffer only newly arriving clusters.
  const target = same && frame.text.length > prefix.length ? frame.text : prefix
  const rate = Math.max(1, Math.min(300, Number.isFinite(speed) ? speed : 48))
  const text = !active || (!paused && (instant || reduce)) ? target : same ? frame.text : ''
  const draining = text.length < target.length && !paused
  const latest = useRef({ target, messageId })
  const delivered = useRef(false)
  useEffect(() => {
    latest.current = { target, messageId }
    if (!same || frame.text !== text || frame.active !== active) {
      setFrame({ id: messageId, text, active })
    }
    if (streaming) delivered.current = false
    if (!streaming && active && text === content && !delivered.current) {
      delivered.current = true
      setFrame({ id: messageId, text, active: false })
      onComplete?.()
    }
  }, [messageId, target, content, text, frame, active, same, streaming, onComplete])
  useEffect(() => {
    if (!draining) return
    // The timer survives frequent upstream renders. No timeout or string per token.
    const chunk = Math.max(1, Math.ceil(rate / 30))
    const interval = Math.round((1000 * chunk) / rate)
    const timer = setInterval(() => {
      const { target: goal, messageId: id } = latest.current
      setFrame((previous) => {
        if (previous.id !== id || !goal.startsWith(previous.text) || previous.text === goal)
          return previous
        const backlog = goal.length - previous.text.length
        // Catch up in bounded time even if an entire document arrives in one packet.
        const step = Math.max(chunk, Math.ceil((backlog * interval) / 1150))
        return { ...previous, text: backlog > 8192 ? goal : advance(previous.text, goal, step) }
      })
    }, interval)
    return () => clearInterval(timer)
  }, [draining, rate, messageId])
  return { text, isTyping: active && (streaming || text !== content) }
}
export function StreamingMarkdown({
  content,
  incomplete,
  className,
  breaks,
  disableLinks,
  sources,
  renderCitation,
  ...options
}: StreamingMarkdownProps) {
  const { text, isTyping } = useTypewriter(content, options)
  return (
    <Body
      content={text}
      className={className}
      breaks={breaks}
      disableLinks={disableLinks}
      sources={sources}
      renderCitation={renderCitation}
      pending={isTyping}
      incomplete={incomplete}
    />
  )
}
export function AIMessage({
  role = 'assistant',
  name,
  avatar,
  footer,
  content,
  incomplete,
  className,
  breaks,
  disableLinks,
  sources,
  renderCitation,
  ...options
}: AIMessageProps) {
  const { text, isTyping } = useTypewriter(content, options)
  return (
    <ChatBubble
      role={role}
      avatar={avatar}
      name={name}
      streaming={isTyping}
      footer={footer}
      className={('au-md-message ' + (className ?? '')).trim()}
    >
      <Body
        content={text}
        pending={isTyping}
        incomplete={incomplete}
        breaks={breaks}
        disableLinks={disableLinks}
        sources={sources}
        renderCitation={renderCitation}
      />
    </ChatBubble>
  )
}
