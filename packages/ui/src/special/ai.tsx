import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUp,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleStop,
  ExternalLink,
  FileText,
  Hourglass,
  MessageCircle,
  Quote,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from './glyphs'
import { useTheme } from '../provider'
import { ElementSeal } from '../seal'
import { classes, percent, safeUrl, useChoice, type ChoiceItem, type SpecialtyProps } from './shared'

export interface ChatBubbleProps extends SpecialtyProps {
  role?: 'assistant' | 'user'
  name?: ReactNode
  avatar?: ReactNode
  children: ReactNode
  footer?: ReactNode
  streaming?: boolean
}

export function ChatBubble({
  role = 'assistant',
  name,
  avatar,
  children,
  footer,
  streaming,
  ...rest
}: ChatBubbleProps) {
  const { t } = useTheme()
  const author = name ?? (role === 'assistant' ? t('助手', 'Assistant') : t('我', 'You'))
  return (
    <article {...classes('au-x-bubble', rest)} data-speaker={role} aria-busy={streaming}>
      {avatar !== null && (avatar ?? (role === 'assistant' ? <ElementSeal size={34} /> : null))}
      <div className="au-x-bubble-main">
        <header>{author}</header>
        <div className="au-x-copy">
          {children}
          {streaming && (
            <span className="au-x-caret" aria-label={t('生成中', 'Generating')} role="status" />
          )}
        </div>
        {footer != null && <footer>{footer}</footer>}
      </div>
    </article>
  )
}

const useDOMEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export interface SenderProps extends SpecialtyProps {
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  /** Invoked once for a non-empty message. Uncontrolled fields clear after submission. */
  onSend?: (message: string) => void
  busy?: boolean
  disabled?: boolean
  onStop?: () => void
  placeholder?: string
  label?: string
  maxLength?: number
  /** Plain Enter, Ctrl/Cmd+Enter, or the send button only. */
  submitOn?: 'enter' | 'mod-enter' | 'button'
  /** Grow with the draft. Defaults to 1–6 rows when enabled. */
  autoSize?: boolean | { minRows?: number; maxRows?: number }
  actions?: ReactNode
}

function rows(value: number | undefined, fallback: number) {
  return value !== undefined && Number.isFinite(value) ? Math.max(1, Math.floor(value)) : fallback
}

function useComposerField(message: string, autoSize: SenderProps['autoSize']) {
  const field = useRef<HTMLTextAreaElement>(null)
  const enabled = !!autoSize
  const bounds = typeof autoSize === 'object' ? autoSize : undefined
  const min = rows(bounds?.minRows, 1)
  const max = Math.max(min, rows(bounds?.maxRows, 6))
  const measure = useCallback(() => {
    const el = field.current
    if (!el || !enabled) return
    const css = getComputedStyle(el)
    const line = parseFloat(css.lineHeight) || parseFloat(css.fontSize) * 1.55 || 22
    const inset = (parseFloat(css.paddingBlockStart) || 0) + (parseFloat(css.paddingBlockEnd) || 0)
    const limit = Math.ceil(line * max + inset)
    const scroll = el.scrollTop
    el.style.height = '0px'
    const natural = el.scrollHeight
    el.style.height = Math.min(limit, Math.max(Math.ceil(line * min + inset), natural)) + 'px'
    el.style.overflowY = natural > limit ? 'auto' : 'hidden'
    if (natural > limit) el.scrollTop = scroll
  }, [min, max, enabled])
  useDOMEffect(measure, [measure, message])
  useDOMEffect(() => {
    const el = field.current
    if (!el || !enabled) return
    // Only inline-size changes can rewrap the draft. Height writes must not
    // recursively trigger a new measurement in the observer.
    let width = el.clientWidth
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (el.clientWidth !== width) {
              measure()
              width = el.clientWidth
            }
          })
        : null
    observer?.observe(el)
    return () => {
      observer?.disconnect()
      el.style.removeProperty('height')
      el.style.removeProperty('overflow-y')
    }
  }, [enabled, measure])
  return { field, rowCount: enabled ? min : 2 }
}

export function Sender({
  value,
  defaultValue = '',
  onChange,
  onSend,
  busy,
  disabled,
  onStop,
  placeholder,
  label,
  maxLength,
  submitOn = 'enter',
  autoSize = false,
  actions,
  ...rest
}: SenderProps) {
  const { t, locale } = useTheme()
  const [message, setMessage] = useChoice(value, defaultValue, onChange)
  const { field, rowCount } = useComposerField(message, autoSize)
  // Send and Stop are different buttons so a late pointer-up cannot submit.
  // If the keyboard's Stop target disappears, keep the user in this composer.
  const stopButton = useRef<HTMLButtonElement | null>(null)
  const restoreDraft = useRef(false)
  const bindStop = useCallback((node: HTMLButtonElement | null) => {
    const old = stopButton.current
    if (!node && old)
      restoreDraft.current = old.ownerDocument.activeElement === old && old.matches(':focus-visible')
    stopButton.current = node
  }, [])
  useDOMEffect(() => {
    if (busy || !restoreDraft.current) return
    restoreDraft.current = false
    const input = field.current
    if (input && !input.disabled && input.ownerDocument.activeElement === input.ownerDocument.body)
      input.focus({ preventScroll: true })
  }, [busy, field])
  const shortcut =
    submitOn === 'button' ? undefined : submitOn === 'mod-enter' ? 'Control+Enter Meta+Enter' : 'Enter'
  const canSend =
    !busy &&
    !disabled &&
    message.trim().length > 0 &&
    (maxLength === undefined || message.length <= maxLength)
  function send() {
    if (!canSend) return
    onSend?.(message.trim())
    if (value === undefined) setMessage('')
    field.current?.focus()
  }
  return (
    <div {...classes('au-x-sender', rest)}>
      <textarea
        rows={rowCount}
        data-autosize={autoSize ? '' : undefined}
        enterKeyHint={submitOn === 'enter' ? 'send' : 'enter'}
        ref={field}
        disabled={disabled}
        maxLength={maxLength}
        aria-label={label ?? t('消息内容', 'Message')}
        value={message}
        placeholder={placeholder ?? t('输入消息…', 'Write a message…')}
        onChange={(event) => setMessage(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (
            event.key !== 'Enter' ||
            submitOn === 'button' ||
            (submitOn === 'mod-enter' && !event.ctrlKey && !event.metaKey) ||
            event.shiftKey ||
            event.altKey ||
            event.nativeEvent.isComposing ||
            event.nativeEvent.keyCode === 229 ||
            event.keyCode === 229
          )
            return
          event.preventDefault()
          if (!event.repeat) send()
        }}
      />
      <div className="au-x-row">
        {actions}
        <small className="au-x-hint">
          {maxLength !== undefined
            ? message.length.toLocaleString(locale) + ' / ' + maxLength.toLocaleString(locale)
            : submitOn === 'button'
              ? t('Enter 换行', 'Enter for a new line')
              : submitOn === 'mod-enter'
                ? t('Ctrl / ⌘ + Enter 发送', 'Ctrl / ⌘ + Enter to send')
                : t('Shift + Enter 换行', 'Shift + Enter for a new line')}
        </small>
        {/* A press on Stop may still be down when the stream completes. */}
        {busy ? (
          <button
            key="stop"
            ref={bindStop}
            type="button"
            className="au-x-action"
            onClick={onStop}
            disabled={disabled || !onStop}
            aria-label={t('停止生成', 'Stop generation')}
          >
            <CircleStop size={18} />
          </button>
        ) : (
          <button
            key="send"
            type="button"
            className="au-x-action"
            onClick={send}
            aria-keyshortcuts={shortcut}
            disabled={!canSend}
            aria-label={t('发送', 'Send')}
          >
            <ArrowUp size={18} />
          </button>
        )}
      </div>
    </div>
  )
}

export interface CitationProps extends SpecialtyProps {
  index: number
  title: string
  href?: string
  children?: ReactNode
  defaultOpen?: boolean
}

export function Citation({ index, title, href, children, defaultOpen, ...rest }: CitationProps) {
  const { t, locale } = useTheme()
  const url = safeUrl(href)
  const heading = (
    <>
      <Quote size={15} aria-hidden />
      <span>
        [{index.toLocaleString(locale)}] {title}
      </span>
    </>
  )
  const link = (caption: ReactNode) => (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {caption}
      <ExternalLink size={14} aria-hidden />
    </a>
  )
  if (children == null)
    return <div {...classes('au-x-source', rest)}>{url ? link(heading) : heading}</div>
  return (
    <details {...classes('au-x-fold au-x-source', rest)} open={defaultOpen}>
      <summary>
        {heading}
        <ChevronRight className="au-x-fold-marker" size={15} aria-hidden />
      </summary>
      <div className="au-x-body">
        {children}
        {url && <div>{link(t('打开来源', 'Open source'))}</div>}
      </div>
    </details>
  )
}

export interface ThinkingPanelProps extends SpecialtyProps {
  title?: ReactNode
  pending?: boolean
  defaultOpen?: boolean
  children: ReactNode
}

export function ThinkingPanel({ title, pending, defaultOpen, children, ...rest }: ThinkingPanelProps) {
  const { t } = useTheme()
  return (
    <details {...classes('au-x-fold', rest)} open={defaultOpen}>
      <summary>
        <Sparkles size={16} aria-hidden />
        {title ?? t('处理记录', 'Activity')}
        <small role="status">{pending ? t('进行中', 'In progress') : t('已完成', 'Complete')}</small>
        <ChevronRight className="au-x-fold-marker" size={15} aria-hidden />
      </summary>
      <div className="au-x-body">{children}</div>
    </details>
  )
}

export type ToolStatus = 'pending' | 'success' | 'error'
export interface ToolCallProps extends SpecialtyProps {
  name: string
  status: ToolStatus
  children?: ReactNode
  onRetry?: () => void
  defaultOpen?: boolean
}

export function ToolCall({ name, status, children, onRetry, defaultOpen, ...rest }: ToolCallProps) {
  const { t } = useTheme()
  const Icon = { pending: Hourglass, success: CircleCheck, error: CircleAlert }[status]
  const statusText = {
    pending: t('调用中', 'Running'),
    success: t('成功', 'Success'),
    error: t('失败', 'Failed'),
  }[status]
  const heading = (
    <>
      <Icon size={16} aria-hidden />
      <code>{name}</code>
      <small role="status">{statusText}</small>
    </>
  )
  const retry = status === 'error' && onRetry
  if (children == null && !retry)
    return (
      <div {...classes('au-x-fold au-x-row', rest)} data-status={status}>
        {heading}
      </div>
    )
  return (
    <details {...classes('au-x-fold', rest)} open={defaultOpen} data-status={status}>
      <summary>
        {heading}
        <ChevronRight className="au-x-fold-marker" size={15} aria-hidden />
      </summary>
      <div className="au-x-body">
        {children}
        {retry && (
          <button type="button" className="au-x-action" onClick={retry}>
            {t('重试', 'Retry')}
          </button>
        )}
      </div>
    </details>
  )
}

export interface ConversationListProps extends SpecialtyProps {
  items: readonly ChoiceItem[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
  label?: string
}

export function ConversationList({
  items,
  value,
  defaultValue = '',
  onChange,
  label,
  ...rest
}: ConversationListProps) {
  const { t } = useTheme()
  const [active, choose] = useChoice(value, defaultValue, onChange)
  return (
    <nav {...classes('au-x-list', rest)} aria-label={label ?? t('会话列表', 'Conversations')}>
      {!items.length && <span>{t('暂无会话', 'No conversations')}</span>}
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          disabled={item.disabled}
          aria-current={active === item.id ? 'true' : undefined}
          onClick={() => choose(item.id)}
        >
          {item.icon ?? <MessageCircle size={17} aria-hidden />}
          <span>
            {item.title}
            {item.description != null && <small>{item.description}</small>}
          </span>
        </button>
      ))}
    </nav>
  )
}

export interface PromptListProps extends SpecialtyProps {
  items: readonly ChoiceItem[]
  onSelect?: (id: string) => void
  label?: string
}

export function PromptList({ items, onSelect, label, ...rest }: PromptListProps) {
  const { t } = useTheme()
  return (
    <div
      {...classes('au-x-list au-x-prompts', rest)}
      role="group"
      aria-label={label ?? t('推荐提问', 'Suggested prompts')}
    >
      {items.map((item) => (
        <button key={item.id} type="button" disabled={item.disabled} onClick={() => onSelect?.(item.id)}>
          {item.icon ?? <Sparkles size={17} aria-hidden />}
          <span>
            {item.title}
            {item.description != null && <small>{item.description}</small>}
          </span>
          <ArrowRight size={15} aria-hidden />
        </button>
      ))}
    </div>
  )
}

export interface AttachmentItem {
  id: string
  name: string
  /** File size in bytes. */
  size?: number
  url?: string
}

export interface AttachmentListProps extends SpecialtyProps {
  items: readonly AttachmentItem[]
  onRemove?: (id: string) => void
}

function formatBytes(size: number, locale: string) {
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB']
  const index = Math.min(units.length - 1, Math.floor(Math.log(Math.max(1, size)) / Math.log(1024)))
  return (size / 1024 ** index).toLocaleString(locale, { maximumFractionDigits: 1 }) + ' ' + units[index]
}

export function AttachmentList({ items, onRemove, ...rest }: AttachmentListProps) {
  const { t, locale } = useTheme()
  return (
    <ul {...classes('au-x-files', rest)} aria-label={t('附件', 'Attachments')}>
      {items.map((item) => {
        const url = safeUrl(item.url)
        return (
          <li key={item.id}>
            <FileText size={18} aria-hidden />
            <span>
              {url ? (
                <a href={url} rel="noopener noreferrer" target="_blank">
                  {item.name}
                </a>
              ) : (
                item.name
              )}
              {item.size != null && Number.isFinite(item.size) && item.size >= 0 && (
                <small>{formatBytes(item.size, locale)}</small>
              )}
            </span>
            {onRemove && (
              <button
                type="button"
                className="au-x-icon"
                aria-label={t('移除附件', 'Remove attachment') + ' ' + item.name}
                onClick={() => onRemove(item.id)}
              >
                <X size={15} />
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export type FeedbackValue = 'up' | 'down' | null
export interface MessageFeedbackProps extends SpecialtyProps {
  value?: FeedbackValue
  defaultValue?: FeedbackValue
  onChange?: (value: FeedbackValue) => void
}

export function MessageFeedback({ value, defaultValue = null, onChange, ...rest }: MessageFeedbackProps) {
  const { t } = useTheme()
  const [chosen, choose] = useChoice(value, defaultValue, onChange)
  return (
    <div
      {...classes('au-x-row au-x-feedback', rest)}
      role="group"
      aria-label={t('评价回答', 'Rate response')}
    >
      {(['up', 'down'] as const).map((kind) => {
        const Icon = kind === 'up' ? ThumbsUp : ThumbsDown
        const title = kind === 'up' ? t('有帮助', 'Helpful') : t('没帮助', 'Not helpful')
        return (
          <button
            type="button"
            key={kind}
            className="au-x-icon"
            aria-label={title}
            title={title}
            aria-pressed={chosen === kind}
            onClick={() => choose(chosen === kind ? null : kind)}
          >
            <Icon size={16} />
          </button>
        )
      })}
    </div>
  )
}

export interface TokenMeterProps extends SpecialtyProps {
  used: number
  limit: number
  label?: string
}

export function TokenMeter({ used, limit, label, ...rest }: TokenMeterProps) {
  const { t, locale } = useTheme()
  const heading = label ?? t('上下文用量', 'Context tokens')
  const text = used.toLocaleString(locale) + ' / ' + limit.toLocaleString(locale)
  return (
    <div {...classes('au-x-meter', rest)} data-over={used > limit}>
      <div className="au-x-pair">
        <span>{heading}</span>
        <span>{text}</span>
      </div>
      <progress aria-label={heading} aria-valuetext={text} value={percent(used, limit)} max={100} />
      {used > limit && <small role="status">{t('超出上限', 'Limit exceeded')}</small>}
    </div>
  )
}
