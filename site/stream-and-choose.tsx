import { useEffect, useRef, useState } from 'react'
import {
  Button,
  Sender,
  ShowChoices,
  useChatStream,
  useI18n,
  useMediaQuery,
  type ChatStreamConnection,
  type ChatStreamRequest,
  type ChoiceOption,
} from '@loie-ui/react'
import { AIMessage } from '@loie-ui/markdown'

// One active reply. Place beside the existing form. Import the React,
// themes and Markdown styles once. Keep the same instance across themes.
interface Props {
  nextId: () => string
  // Forward connection.signal; push deltas starting at 1 and call finish
  // only when the service confirms its final sequence number.
  connect: (text: string, connection: ChatStreamConnection) => ReturnType<ChatStreamRequest['connect']>
  // The host supplies offered actions. Never execute arbitrary reply text.
  offer?: { messageId: string; options: readonly ChoiceOption[] }
  // Return true only after checking the actual service result. For a service
  // that promises a receipt, reject missing, empty or mismatched receipts.
  choose: (messageId: string, value: string, signal: AbortSignal) => Promise<boolean>
}

export function StreamAndChoose({ nextId, connect, offer, choose }: Props) {
  const { t } = useI18n()
  const { snapshot, start, stop } = useChatStream()
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [question, setQuestion] = useState('')
  const [accepted, setAccepted] = useState<string>()
  const [selected, setSelected] = useState<string[]>([])
  const [unconfirmed, setUnconfirmed] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const composer = useRef<HTMLDivElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const follow = useRef(false)
  const current = useRef<string | null>(null)
  const pending = useRef<AbortController | null>(null)
  const touch = useMediaQuery('(pointer: coarse)')
  const live = snapshot?.phase === 'streaming'
  const incomplete = !!snapshot && !live && snapshot.phase !== 'done'
  useEffect(() => () => pending.current?.abort(), [])

  // Follow height changes while the reader is at the latest reply. Long text
  // can grow beyond the scroll container before the first token even arrives.
  // Keep focus in the draft. Stop following when the reader scrolls away.
  useEffect(() => {
    const reveal = () => {
      if (!follow.current || document.hidden) return
      const target = live ? composer.current : feedback.current
      target?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    }
    reveal()
    if (!live && !saving) {
      follow.current = false
      return
    }
    const observer = live && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(reveal) : null
    if (panel.current) observer?.observe(panel.current)
    const stopFollowing = (event: Event) => {
      if (
        (event.type === 'keydown' || event.type === 'pointerdown') &&
        event.target === composer.current?.querySelector('textarea')
      )
        return
      follow.current = false
      observer?.disconnect()
    }
    const events = ['wheel', 'touchmove', 'keydown', 'pointerdown']
    for (const event of events)
      window.addEventListener(event, stopFollowing, { passive: true, capture: true })
    return () => {
      observer?.disconnect()
      for (const event of events) window.removeEventListener(event, stopFollowing, true)
    }
  }, [live, saving, unconfirmed, snapshot?.phase, snapshot?.messageId])

  function send(text: string) {
    if (pending.current || live) return false
    const messageId = nextId()
    if (
      messageId === current.current ||
      !start({ messageId, connect: (stream) => connect(text, stream) })
    )
      return false
    current.current = messageId
    follow.current = true
    setSelected([])
    setQuestion(text)
    setAccepted(undefined)
    setUnconfirmed(false)
    return true
  }
  const options =
    snapshot?.phase === 'done' && offer?.messageId === snapshot.messageId ? offer.options : []

  const canChoose = (value: string) => options.some((o) => o.value === value && !o.disabled)
  async function submit([value]: string[]) {
    if (!snapshot || snapshot.messageId !== current.current || pending.current || !canChoose(value))
      return false
    const controller = new AbortController()
    pending.current = controller
    follow.current = true
    setSaving(true)
    setUnconfirmed(false)
    try {
      const confirmed = await choose(snapshot.messageId, value, controller.signal)
      if (!controller.signal.aborted && confirmed === true) {
        setAccepted(snapshot.messageId)
        return true
      }
    } catch {
      // A rejected request can still have reached the service. Never auto-retry it.
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
    if (!controller.signal.aborted) setUnconfirmed(true)
    return false
  }

  return (
    <section
      ref={panel}
      aria-label={t('助手', 'Assistant')}
      style={{ minWidth: 0, display: 'grid', gap: 12 }}
    >
      {question && <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{question}</p>}
      {snapshot && snapshot.content && (
        <AIMessage
          messageId={snapshot.messageId}
          content={snapshot.content}
          streaming={live}
          incomplete={incomplete}
          instant
        />
      )}
      {incomplete && (
        <div ref={feedback}>
          <p role="status">
            {snapshot.phase === 'stopped'
              ? t('已停止。', 'Stopped.')
              : snapshot.content
                ? t('回复中断，已保留收到的内容。', 'The reply was interrupted. Received text was kept.')
                : snapshot.error === 'connection'
                  ? t('连接失败，没有收到回复。', 'Connection failed before the reply started.')
                  : t('没有收到有效回复。', 'No valid response received.')}
          </p>
          {snapshot.phase === 'failed' && !snapshot.content && (
            <Button
              type="button"
              onClick={(event) => {
                if (send(question) && event.detail === 0)
                  composer.current?.querySelector('textarea')?.focus({ preventScroll: true })
              }}
            >
              {t('重新提问', 'Ask again')}
            </Button>
          )}
        </div>
      )}
      {snapshot?.phase === 'done' && options.length > 0 && (
        <ShowChoices
          key={snapshot.messageId}
          required
          submitted={accepted === snapshot.messageId}
          question={t('下一步', 'Next step')}
          options={options}
          value={selected}
          onChange={setSelected}
          busy={saving}
          onSubmit={submit}
        />
      )}
      {saving && (
        <div role="status" ref={feedback}>
          {t('正在等待确认…', 'Waiting for confirmation…')}
        </div>
      )}
      {unconfirmed && (
        <div ref={feedback}>
          <p role="alert">
            {t(
              '还没收到确认。请核对处理结果，再决定是否重试。',
              'No confirmation received. Check the result before retrying.',
            )}
          </p>
          {canChoose(selected[0]) && (
            <Button type="button" onClick={() => void submit(selected)}>
              {t('重试所选项', 'Retry selected option')}
            </Button>
          )}
        </div>
      )}
      <div ref={composer} style={{ minWidth: 0, display: 'grid', gap: 8 }}>
        {live && !snapshot.content && (
          <span role="status">{t('等待首段回复…', 'Waiting for a reply…')}</span>
        )}
        <Sender
          value={draft}
          onChange={setDraft}
          maxLength={2000}
          busy={live}
          disabled={saving}
          onStop={() => {
            follow.current = true
            stop()
          }}
          submitOn={touch ? 'button' : 'enter'}
          onSend={(text) => {
            if (send(text)) setDraft('')
          }}
        />
      </div>
    </section>
  )
}
