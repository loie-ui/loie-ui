import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type AriaAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Button, IconButton } from './base'
import { TextArea } from './forms'
import { Icon, type IconName } from './icon'
import { useTheme } from './provider'
import { cx, useValue, type Control } from './utils'

type ViewProps = Pick<AriaAttributes, 'aria-label'> & { className?: string; style?: CSSProperties }
type Operation = void | Promise<void>
const useDOMEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Block operations in the same tick before React commits a disabled button.
// Terminal operations remain locked until the owner replaces their keyed view.
function useRequest(terminal = false) {
  const [state, set] = useState<'idle' | 'busy' | 'error' | 'done'>('idle')
  const locked = useRef(false),
    version = useRef(0)
  useDOMEffect(
    () => () => {
      version.current++
    },
    [],
  )
  async function run(action: () => Operation) {
    if (locked.current) return
    locked.current = true
    const ticket = ++version.current
    set('busy')
    try {
      await action()
      if (ticket !== version.current) return
      locked.current = terminal
      set('done')
    } catch {
      if (ticket === version.current) {
        locked.current = false
        set('error')
      }
    }
  }
  return { run, busy: state === 'busy', failed: state === 'error', done: state === 'done' }
}

export interface TranscriptItem {
  /** Unique stable key; preserve existing IDs when loading older messages. */
  id: string
  children: ReactNode
}
export interface ChatTranscriptProps extends ViewProps {
  items: readonly TranscriptItem[]
  height?: CSSProperties['height']
  /** Distance in pixels from the bottom that resumes automatic following. */
  followThreshold?: number
  /** Initially mount only the last N messages. Reveal local history before loading remote history. */
  historyPageSize?: number
  /** Offer a previous-screen action when content extends above the viewport. */
  showScrollHint?: boolean
  /** Fires only when automatic following changes, not for each scroll event. */
  onFollowChange?: (following: boolean) => void
  hasMore?: boolean
  loading?: boolean
  onLoadOlder?: () => Operation
}

interface Position {
  index: number
  id: string | undefined
}

function locate(items: readonly TranscriptItem[], target: Position) {
  if (target.id === undefined) return -1
  if (items[target.index]?.id === target.id) return target.index
  return items.findIndex((item) => item.id === target.id)
}

// Keep already mounted rows and any controls inside them alive on append.
// A history page is a progressive reveal, not fixed-height virtualization.
function useHistoryWindow(items: readonly TranscriptItem[], pageSize?: number) {
  const size = pageSize && Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 0
  const initial = size ? Math.max(0, items.length - size) : 0
  const [first, setFirst] = useState(() => ({ size, index: initial, id: items[initial]?.id }))
  const prior = first.size === size && size ? locate(items, first) : -1
  const start = prior < 0 ? initial : first.index === 0 ? 0 : prior
  const id = items[start]?.id
  useDOMEffect(() => {
    if (first.size !== size || first.index !== start || first.id !== id)
      setFirst({ size, index: start, id })
  }, [first, id, size, start])
  const reveal = () => {
    const index = Math.max(0, start - size)
    setFirst({ size, index, id: items[index]?.id })
  }
  return { visible: start ? items.slice(start) : items, start, reveal }
}

interface Anchor {
  row: Element
  offset: number
}
function readAnchor(viewport: HTMLDivElement, list: HTMLDivElement): Anchor | null {
  const top = viewport.getBoundingClientRect().top
  let first = 0,
    last = list.children.length
  while (first < last) {
    const middle = (first + last) >> 1
    if (list.children[middle].getBoundingClientRect().bottom <= top) first = middle + 1
    else last = middle
  }
  const row = list.children[first]
  return row ? { row, offset: row.getBoundingClientRect().top - top } : null
}

export function ChatTranscript({
  items,
  height = 360,
  followThreshold = 28,
  historyPageSize,
  showScrollHint = false,
  onFollowChange,
  hasMore = true,
  loading = false,
  onLoadOlder,
  className,
  style,
  'aria-label': label,
}: ChatTranscriptProps) {
  const { t, size } = useTheme(),
    logId = useId()
  const view = useRef<HTMLDivElement>(null),
    body = useRef<HTMLDivElement>(null)
  const previousFirst = useRef<string | undefined>(undefined)
  const anchor = useRef<Anchor | null>(null)
  const follow = useRef(true)
  const [above, setAbove] = useState(false)
  const [pauseAt, setPauseAt] = useState<Position | null>(null)
  const { visible, start, reveal } = useHistoryWindow(items, historyPageSize)
  const paused = pauseAt !== null
  const seen = pauseAt ? locate(items, pauseAt) : -1
  const unread = seen < 0 ? 0 : items.length - seen - 1
  const tail = useRef({ index: items.length - 1, id: items.at(-1)?.id, onFollowChange })
  useDOMEffect(() => {
    tail.current = { index: items.length - 1, id: items.at(-1)?.id, onFollowChange }
  })
  const request = useRequest()
  const loadingHistory = loading || request.busy
  const threshold = Number.isFinite(followThreshold) ? Math.max(0, followThreshold) : 28
  const record = useCallback(() => {
    const el = view.current,
      list = body.current
    if (!el || !list) return
    if (showScrollHint) setAbove(el.scrollTop > 2)
    const nearEnd = el.scrollHeight - el.clientHeight - el.scrollTop <= threshold
    if (follow.current !== nearEnd) {
      follow.current = nearEnd
      const { index, id, onFollowChange: notify } = tail.current
      setPauseAt(nearEnd ? null : { index, id })
      notify?.(nearEnd)
    }
    anchor.current = readAnchor(el, list)
  }, [threshold, showScrollHint])
  const jump = useCallback(() => {
    const el = view.current
    if (!el) return
    el.scrollTop = el.scrollHeight
    record()
  }, [record])
  const restore = useCallback(
    (preserveFirst = false) => {
      const el = view.current,
        list = body.current,
        stored = anchor.current
      if (!el || !list) return
      if ((preserveFirst || !follow.current) && stored && stored.row.parentElement === list) {
        const diff =
          stored.row.getBoundingClientRect().top - el.getBoundingClientRect().top - stored.offset
        if (Math.abs(diff) > 0.5) el.scrollTop += diff
        record()
      } else if (follow.current) jump()
      // A deleted or temporarily unmeasurable anchor is not a request to
      // abandon the current reading position.
      else record()
    },
    [jump, record],
  )
  // Observe the first visible message rather than the total scroll height:
  // prepending history and appending streamed tokens can happen together.
  useDOMEffect(() => {
    const next = visible[0]?.id
    const prepend = previousFirst.current !== undefined && previousFirst.current !== next
    previousFirst.current = next
    restore(prepend)
  })
  useDOMEffect(() => {
    const el = view.current,
      list = body.current
    if (!el || !list || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => restore())
    observer.observe(el)
    observer.observe(list)
    return () => observer.disconnect()
  }, [restore])
  const title = label ?? t('对话记录', 'Chat transcript')
  return (
    <section className={cx('au-wf', 'au-transcript', className)} data-size={size} style={style}>
      <div className={cx('au-wf-tools', showScrollHint && 'au-transcript-tools')}>
        <strong>{title}</strong>
        {showScrollHint && above ? (
          <Button
            size="small"
            variant="ghost"
            aria-controls={logId}
            aria-label={t('向上翻一屏', 'Previous screen')}
            icon={<Icon name="up" size={14} />}
            onClick={() => {
              const el = view.current
              if (!el) return
              el.scrollTop = Math.max(0, el.scrollTop - el.clientHeight * 0.85)
              record()
              el.focus({ preventScroll: true })
            }}
          >
            {t('上文', 'Earlier')}
          </Button>
        ) : (
          (start > 0 || (hasMore && onLoadOlder)) && (
            <Button
              size="small"
              variant="ghost"
              aria-controls={logId}
              disabled={loadingHistory}
              loading={loadingHistory}
              onClick={() => {
                if (start > 0) {
                  reveal()
                  view.current?.focus({ preventScroll: true })
                } else if (onLoadOlder) {
                  void request.run(onLoadOlder)
                }
              }}
            >
              {t('加载更早的消息', 'Load older messages')}
            </Button>
          )
        )}
      </div>
      {request.failed && (
        <span role="alert">{t('历史消息加载失败，请重试', 'Failed to load history. Try again.')}</span>
      )}
      <div
        className="au-transcript-window"
        style={{ height }}
        data-above={(showScrollHint && above) || undefined}
      >
        <div
          ref={view}
          role="log"
          id={logId}
          aria-label={title}
          tabIndex={0}
          onScroll={record}
          aria-live={paused ? 'off' : 'polite'}
          aria-relevant="additions"
          aria-busy={loadingHistory}
          className="au-transcript-log"
        >
          <div ref={body} className="au-transcript-list">
            {visible.map((item) => (
              <div key={item.id} className="au-transcript-row">
                {item.children}
              </div>
            ))}
          </div>
          {!items.length && !loadingHistory && <p>{t('还没有消息', 'No messages yet')}</p>}
        </div>
        {paused && (
          <Button
            size="small"
            className="au-transcript-latest"
            aria-label={t('回到最新消息', 'Jump to latest')}
            aria-describedby={unread ? logId + '-unread' : undefined}
            aria-controls={logId}
            icon={<Icon name="down" size={16} />}
            onClick={() => {
              jump()
              view.current?.focus({ preventScroll: true })
            }}
          >
            {unread > 0 && (
              <span id={logId + '-unread'}>
                {unread +
                  (unread === 1 ? t(' 条新消息', ' new message') : t(' 条新消息', ' new messages'))}
              </span>
            )}
            {t('回到最新消息', 'Jump to latest')}
          </Button>
        )}
      </div>
    </section>
  )
}

export interface ApprovalDecision {
  id: string
  decision: 'approved' | 'rejected'
  reason: string
}
export interface ToolApprovalProps extends ViewProps {
  /** Tool invocation identifier. Provide a new ID for each request. */
  id: string
  title: ReactNode
  description?: ReactNode
  /**
   * Pass null while waiting for an authoritative decision. A matching result
   * is the only source of a confirmed verdict. Omit for local echo only.
   */
  result?: ApprovalDecision | null
  /** Keep an already submitted request locked across navigation and remounts. */
  pending?: boolean
  /** Keep the reason in the host when switching conversations. */
  reason?: string
  onReasonChange?: (reason: string) => void
  disabled?: boolean
  /** Submit a proposed decision. The server must authorize, deduplicate and execute the tool. */
  onDecision?: (result: ApprovalDecision) => Operation
}
export function ToolApproval(props: ToolApprovalProps) {
  return <ApprovalRequest key={props.id} {...props} />
}
function ApprovalRequest({
  id,
  title,
  description,
  disabled,
  result,
  pending: awaiting = false,
  reason: suppliedReason,
  onReasonChange,
  onDecision,
  style,
  className,
  'aria-label': label,
}: ToolApprovalProps) {
  const { t, size } = useTheme(),
    heading = useId(),
    field = useId(),
    warning = useId()
  const [reason, edit] = useValue(suppliedReason, '', onReasonChange)
  const [invalid, mark] = useState(false)
  const [saved, save] = useState<ApprovalDecision | null>(null)
  const pending = useRef<ApprovalDecision | null>(null)
  const input = useRef<HTMLTextAreaElement>(null),
    response = useRef<HTMLDivElement>(null)
  const request = useRequest(true)
  const mismatch = !id.trim() || (result != null && result.id !== id)
  const invalidResult =
    result != null &&
    (typeof result.reason !== 'string' ||
      (result.decision !== 'approved' && result.decision !== 'rejected'))
  const controlled = result !== undefined
  const confirmed = result != null && !mismatch && !invalidResult
  const [wasConfirmed, markConfirmed] = useState(confirmed)
  useDOMEffect(() => {
    if (confirmed) markConfirmed(true)
  }, [confirmed])
  const decision = controlled ? result : saved
  const locked = disabled || awaiting || request.busy || request.done || wasConfirmed || !onDecision
  const restoreFocus = useRef(false)
  useDOMEffect(() => {
    // A queue acknowledgement must never be promoted to a service verdict.
    if (controlled) {
      pending.current = null
      save(null)
    } else if (request.done && pending.current) {
      save(pending.current)
      pending.current = null
    }
  }, [controlled, request.done])
  useDOMEffect(() => {
    if (request.failed) restoreFocus.current = false
    if (!restoreFocus.current || !response.current) return
    const doc = response.current.ownerDocument
    // Never pull focus from a composer the user moved to while waiting.
    if (doc.activeElement === doc.body) response.current.focus({ preventScroll: true })
    restoreFocus.current = false
  }, [request.done, request.failed, awaiting, decision])
  const choose = (verdict: ApprovalDecision['decision']) => {
    if (locked || decision || mismatch || !onDecision) return
    if (verdict === 'rejected' && !reason.trim()) {
      mark(true)
      input.current?.focus()
      return
    }
    const record = { id, decision: verdict, reason: reason.trim() }
    void request.run(() => {
      const area = input.current?.closest('.au-approval')
      restoreFocus.current = !!area?.contains(area.ownerDocument.activeElement)
      pending.current = controlled ? null : record
      return onDecision({ ...record })
    })
  }
  return (
    <section
      className={cx('au-wf', 'au-approval', className)}
      data-size={size}
      style={style}
      aria-label={label}
      aria-labelledby={label ? undefined : heading}
      aria-busy={!decision && (request.busy || awaiting)}
    >
      <div className="au-wf-tools">
        <strong id={heading}>
          <Icon name="safety" />
          {title}
        </strong>
        <code>{id}</code>
      </div>
      {description != null && <div>{description}</div>}
      {mismatch ? (
        <div role="alert">{t('请求编号不匹配，已阻止操作', 'Invalid request ID. Actions blocked.')}</div>
      ) : invalidResult ? (
        <div role="alert">{t('审批结果无效，已阻止操作', 'Invalid decision. Actions blocked.')}</div>
      ) : decision ? (
        <div
          tabIndex={-1}
          ref={response}
          role="status"
          className="au-approval-result"
          data-result={decision.decision}
          data-source={controlled ? 'server' : 'local'}
        >
          <strong>
            <Icon name={decision.decision === 'approved' ? 'check' : 'close'} />
            {/* Only a matching result from the host is a verdict. */}
            {controlled
              ? decision.decision === 'approved'
                ? t('已批准', 'Approved')
                : t('已拒绝', 'Rejected')
              : decision.decision === 'approved'
                ? t('已记录你的选择：批准', 'Your choice was recorded: approve')
                : t('已记录你的选择：拒绝', 'Your choice was recorded: reject')}
          </strong>
          {decision.reason && <p>{decision.reason}</p>}
          {!controlled && (
            <div>
              <small>
                {t('只保存在本页，还没有得到确认。', 'Kept on this page only. Not confirmed yet.')}
              </small>
            </div>
          )}
        </div>
      ) : wasConfirmed ? (
        <div role="status">{t('正在同步审批结果', 'Syncing the decision')}</div>
      ) : request.done || awaiting ? (
        <div role="status" ref={response} tabIndex={-1} data-source="pending">
          <strong>
            <Icon name="clock" />
            {t('决定已提交，等待确认', 'Decision submitted. Waiting for confirmation')}
          </strong>
        </div>
      ) : (
        <>
          <label htmlFor={field}>{t('处理理由（拒绝时必填）', 'Reason (required for rejection)')}</label>
          <TextArea
            id={field}
            rows={2}
            ref={input}
            value={reason}
            disabled={locked}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? warning : undefined}
            onChange={(e) => {
              edit(e.currentTarget.value)
              mark(false)
            }}
          />
          {invalid && (
            <span role="alert" id={warning}>
              {t('请填写拒绝理由', 'Provide a reason for rejection')}
            </span>
          )}
          {request.failed && (
            <span role="alert">{t('提交失败，请重试', 'Submission failed. Try again.')}</span>
          )}
          <div className="au-wf-buttons">
            <Button disabled={locked} onClick={() => choose('rejected')}>
              {t('拒绝', 'Reject')}
            </Button>
            <Button variant="primary" disabled={locked} onClick={() => choose('approved')}>
              {t('批准', 'Approve')}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}

export type RunStatus = 'pending' | 'running' | 'success' | 'error' | 'cancelled'
export interface RunStep {
  id: string
  title: string
  status: RunStatus
  description?: ReactNode
  /** Steps with the same nonempty label belong to one parallel group. */
  parallel?: string
}
export interface RunTimelineProps extends ViewProps {
  items: readonly RunStep[]
  onRetry?: (id: string) => Operation
  onCancel?: (id: string) => Operation
}
const statusIcon: Record<RunStatus, IconName> = {
  pending: 'clock',
  running: 'play',
  success: 'check',
  error: 'alert',
  cancelled: 'stop',
}
function StepAction({
  id,
  retry,
  action,
}: {
  id: string
  retry: boolean
  action: (id: string) => Operation
}) {
  const { t } = useTheme()
  const request = useRequest(true)
  return (
    <div className="au-step-action">
      {request.done ? (
        <small role="status">
          {retry ? t('已请求重试', 'Retry requested') : t('已请求取消', 'Cancellation requested')}
        </small>
      ) : (
        <Button
          size="small"
          loading={request.busy}
          icon={<Icon name={retry ? 'regenerate' : 'stop'} size={14} />}
          onClick={() => void request.run(() => action(id))}
        >
          {retry ? t('重试', 'Retry') : t('取消', 'Cancel')}
        </Button>
      )}
      {request.failed && <span role="alert">{t('请求失败，请重试', 'Request failed. Try again.')}</span>}
    </div>
  )
}
export function RunTimeline({
  items,
  onRetry,
  onCancel,
  style,
  className,
  'aria-label': label,
}: RunTimelineProps) {
  const { t, size } = useTheme()
  const statuses: Record<RunStatus, string> = {
    pending: t('等待中', 'Pending'),
    running: t('运行中', 'Running'),
    success: t('成功', 'Succeeded'),
    error: t('失败', 'Failed'),
    cancelled: t('已取消', 'Cancelled'),
  }
  return (
    <ol
      className={cx('au-wf', 'au-run', className)}
      style={style}
      data-size={size}
      aria-label={label ?? t('运行进度', 'Run timeline')}
    >
      {items.map((step) => {
        const retry = step.status === 'error'
        const action = retry
          ? onRetry
          : step.status === 'running' || step.status === 'pending'
            ? onCancel
            : undefined
        return (
          <li key={step.id} data-status={step.status} aria-label={step.title}>
            <span className="au-run-dot">
              <Icon name={statusIcon[step.status]} size={15} />
            </span>
            <div className="au-run-copy">
              <strong>{step.title}</strong>
              <small role="status">{statuses[step.status]}</small>
              {step.parallel && (
                <small className="au-parallel">
                  <Icon name="pipeline" size={14} />
                  {t('并行组', 'Parallel group')} {step.parallel}
                </small>
              )}
              {step.description != null && <div>{step.description}</div>}
            </div>
            {/* Starting a queued task must not unlock its pending cancellation. */}
            {action && (
              <StepAction key={retry ? 'retry' : 'cancel'} id={step.id} retry={retry} action={action} />
            )}
          </li>
        )
      })}
    </ol>
  )
}
export interface MessageBranchesProps extends ViewProps, Control<string> {
  items: readonly TranscriptItem[]
  busy?: boolean
  /** Request an alternative for the visible branch. The host supplies the updated items. */
  onRegenerate?: (id: string) => Operation
}
export function MessageBranches({
  items,
  value,
  defaultValue,
  onChange,
  onRegenerate,
  busy,
  style,
  className,
  'aria-label': label,
}: MessageBranchesProps) {
  const { t, number, size, dir } = useTheme()
  const [local, setLocal] = useState(defaultValue)
  const selected = value ?? local
  const index = Math.max(
    0,
    items.findIndex((i) => i.id === selected),
  )
  const branch = items[index]
  const request = useRequest()
  const [target, setTarget] = useState<string>()
  const region = useId()
  const locked = busy || request.busy
  function move(index: number) {
    const next = items[index]
    if (!next || next === branch) return
    if (value === undefined) setLocal(next.id)
    onChange?.(next.id)
  }
  const title = label ?? t('消息版本', 'Message versions')
  return (
    <section
      className={cx('au-wf', 'au-branches', className)}
      data-size={size}
      style={style}
      aria-label={title}
    >
      <div id={region} key={branch?.id}>
        {branch?.children ?? t('暂无版本', 'No versions yet')}
      </div>
      {branch && (
        <div className="au-wf-tools">
          <div
            className="au-wf-buttons"
            role="group"
            aria-label={title}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.ctrlKey || e.metaKey || e.altKey) return
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault()
                move(index + ((e.key === 'ArrowRight') !== (dir === 'rtl') ? 1 : -1))
              } else if (e.key === 'Home' || e.key === 'End') {
                e.preventDefault()
                move(e.key === 'Home' ? 0 : items.length - 1)
              }
            }}
          >
            <IconButton
              name={dir === 'rtl' ? 'right' : 'left'}
              size="small"
              label={t('上一版', 'Previous version')}
              disabled={index === 0}
              aria-controls={region}
              onClick={() => move(index - 1)}
            />
            <span aria-live="polite">
              {number(index + 1)} / {number(items.length)}
            </span>
            <IconButton
              name={dir === 'rtl' ? 'left' : 'right'}
              size="small"
              label={t('下一版', 'Next version')}
              disabled={index === items.length - 1}
              aria-controls={region}
              onClick={() => move(index + 1)}
            />
          </div>
          {onRegenerate && (
            <Button
              size="small"
              loading={locked}
              icon={<Icon name="regenerate" size={16} />}
              onClick={() => {
                setTarget(branch.id)
                void request.run(() => onRegenerate(branch.id))
              }}
            >
              {t('重新生成', 'Regenerate')}
            </Button>
          )}
        </div>
      )}
      {target === branch?.id && request.failed && (
        <span role="alert">{t('生成失败，请重试', 'Generation failed. Try again.')}</span>
      )}
      {target === branch?.id && request.done && !busy && (
        <small role="status">{t('已请求新版本', 'Alternative requested')}</small>
      )}
    </section>
  )
}
