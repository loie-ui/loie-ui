import * as React from 'react'
import { Button, IconButton } from './base'
import { Icon } from './icon'
import { ElementSeal } from './seal'
import { useTheme } from './provider'
import { NoticeSurface, enterModal, enterStack, nextOrder, useTopModal } from './notice-layer'
import { createNoticeQueue, type NotificationApi, type UseNotificationOptions } from './feedback-queue'
import { cx, useValue } from './utils'
import { useCompanionSignal } from './companion-signals'

type Content = React.ReactNode
type OpenState = {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}
function useOpen({ open, defaultOpen = false, onOpenChange }: OpenState) {
  return useValue(open, defaultOpen, onOpenChange)
}
export interface ModalProps extends OpenState {
  title: Content
  children?: Content
  footer?: Content
  /** An optional built-in button for uncontrolled usage. */
  trigger?: string
  width?: React.CSSProperties['width']
  onCancel?: () => void
  onOk?: () => void | boolean | Promise<boolean | void>
  okText?: Content
  cancelText?: Content
  maskClosable?: boolean
  className?: string
}
export interface DrawerProps extends Omit<ModalProps, 'okText' | 'cancelText' | 'onOk' | 'onCancel'> {
  placement?: 'left' | 'right' | 'top' | 'bottom'
  onClose?: () => void
}

// Child effects run before the parent's. Mount nested surfaces in the browser
// top layer only after their owning dialog has completed showModal().
import { ParentDialogReady } from './layer-context'
function DialogSurface({
  title,
  children,
  footer,
  trigger,
  width,
  onCancel,
  onOk,
  okText,
  cancelText,
  maskClosable = true,
  className,
  placement,
  ...state
}: ModalProps & { placement?: DrawerProps['placement'] }) {
  const { t } = useTheme()
  const [open, setOpen] = useOpen(state)
  const hostReady = React.useContext(ParentDialogReady)
  const [ready, setReady] = React.useState(false)
  const node = React.useRef<HTMLDialogElement>(null)
  const id = React.useId()
  const [busy, setBusy] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  // A late confirmation must not close the next dialog instance after a reopen.
  const [request] = React.useState(() => ({ ticket: 0 }))
  React.useEffect(() => {
    if (!open || !hostReady) {
      setReady(false)
      return
    }
    const d = node.current!
    const doc = d.ownerDocument
    const lastFocus = doc.activeElement
    if (typeof d.showModal === 'function') d.showModal()
    else d.setAttribute('open', '')
    const leave = enterModal(d)
    setReady(true)
    setFailed(false)
    setBusy(false)
    return () => {
      leave()
      request.ticket++
      if (d.open && typeof d.close === 'function') d.close()
      else d.removeAttribute('open')
      if (
        doc.defaultView &&
        lastFocus instanceof doc.defaultView.HTMLElement &&
        lastFocus.isConnected &&
        (d.contains(doc.activeElement) || doc.activeElement === doc.body)
      )
        lastFocus.focus({ preventScroll: true })
    }
  }, [open, hostReady, request])
  function cancel() {
    if (!busy) {
      setOpen(false)
      onCancel?.()
    }
  }
  async function confirm() {
    if (busy) return
    const ticket = ++request.ticket
    setFailed(false)
    try {
      const result = onOk?.()
      if (result instanceof Promise) setBusy(true)
      const close = result instanceof Promise ? await result : result
      if (ticket === request.ticket && close !== false) setOpen(false)
    } catch {
      if (ticket === request.ticket) setFailed(true)
    } finally {
      if (ticket === request.ticket) setBusy(false)
    }
  }
  return (
    <>
      {trigger && (
        <Button aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          {trigger}
        </Button>
      )}
      <dialog
        className={cx('au-dialog', placement && 'au-drawer', className)}
        data-placement={placement}
        style={{ width }}
        aria-labelledby={id}
        aria-modal="true"
        aria-busy={busy}
        ref={node}
        onCancel={(e) => {
          if (e.target !== e.currentTarget) return
          e.stopPropagation()
          e.preventDefault()
          cancel()
        }}
        onClose={(e) => {
          if (e.currentTarget === e.target && open && !e.currentTarget.open) cancel()
        }}
        onClick={(e) => {
          if (!maskClosable || e.target !== e.currentTarget) return
          const r = e.currentTarget.getBoundingClientRect()
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            cancel()
        }}
      >
        {open && hostReady && (
          <ParentDialogReady.Provider value={ready}>
            <header className="au-dialog-head">
              <ElementSeal size={28} />
              <h2 id={id}>{title}</h2>
              <IconButton label={t('关闭', 'Close')} name="close" disabled={busy} onClick={cancel} />
            </header>
            <div className="au-dialog-body">
              {children}
              {failed && <p role="alert">{t('操作失败，请重试', 'Action failed. Try again.')}</p>}
            </div>
            {footer !== null && (!placement || footer !== undefined) && (
              <footer className="au-dialog-actions">
                {footer !== undefined ? (
                  footer
                ) : (
                  <>
                    <Button disabled={busy} onClick={cancel}>
                      {cancelText ?? t('取消', 'Cancel')}
                    </Button>
                    <Button loading={busy} variant="primary" onClick={confirm}>
                      {okText ?? t('确定', 'OK')}
                    </Button>
                  </>
                )}
              </footer>
            )}
          </ParentDialogReady.Provider>
        )}
      </dialog>
    </>
  )
}

export function Modal(props: ModalProps) {
  return <DialogSurface {...props} />
}
export function Drawer({ placement = 'right', onClose, ...props }: DrawerProps) {
  return <DialogSurface {...props} placement={placement} onCancel={onClose} />
}

type AnchorProps = {
  'aria-expanded'?: boolean
  'aria-controls'?: string
  'aria-describedby'?: string
  'aria-haspopup'?: 'dialog'
  onClick?: React.MouseEventHandler
}
type SurfaceState = OpenState & {
  children: React.ReactElement<AnchorProps> | string
  placement?: 'top' | 'bottom' | 'left' | 'right'
}
export interface TooltipProps extends SurfaceState {
  title: Content
}
export interface PopoverProps extends SurfaceState {
  title?: Content
  content: Content
}
export interface PopconfirmProps extends SurfaceState {
  title: Content
  description?: Content
  onConfirm?: () => void
  onCancel?: () => void
  okText?: Content
  cancelText?: Content
}

// All bubbles share document-level Escape handling, including hover hints.
// Let the last opened surface handle it before an enclosing editor can close.
const bubbles = new WeakMap<Document, HTMLElement[]>()

function Bubble({
  children,
  placement = 'top',
  title,
  content,
  tip = false,
  actions,
  ...state
}: SurfaceState & {
  title?: Content
  content: Content
  tip?: boolean
  actions?: PopconfirmProps
}) {
  const [open, setOpen] = useOpen(state)
  const hostReady = React.useContext(ParentDialogReady)
  const { t } = useTheme()
  const anchor = React.useRef<HTMLSpanElement>(null)
  const layer = React.useRef<HTMLDivElement>(null)
  const id = React.useId()
  const latest = React.useRef<() => void>(() => {})
  const focused = React.useRef(false),
    hovered = React.useRef(false)
  const leaveTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  function clearLeave() {
    clearTimeout(leaveTimer.current)
  }
  React.useEffect(() => clearLeave, [])
  function close() {
    const panel = layer.current
    if (!tip && panel?.contains(panel.ownerDocument.activeElement)) {
      anchor.current
        ?.querySelector<HTMLElement>('button,a,[tabindex],input,select,textarea')
        ?.focus({ preventScroll: true })
    }
    setOpen(false)
  }
  React.useEffect(() => {
    latest.current = close
  })
  React.useEffect(() => {
    if (!open || !hostReady) return
    const a = anchor.current!,
      el = layer.current!,
      doc = a.ownerDocument
    const win = doc.defaultView!
    if (typeof el.showPopover === 'function') {
      el.setAttribute('popover', 'manual')
      el.showPopover()
    }
    const position = () => {
      const anchorBox = a.getBoundingClientRect()
      const { width, height } = el.getBoundingClientRect()
      const gap = 8,
        W = win.innerWidth,
        H = win.innerHeight
      const top = anchorBox.top - gap - height,
        bottom = anchorBox.bottom + gap
      const left = anchorBox.left - gap - width,
        right = anchorBox.right + gap
      let x = anchorBox.left + (anchorBox.width - width) / 2,
        y = anchorBox.top + (anchorBox.height - height) / 2
      if (placement === 'top') y = top >= gap || bottom + height > H - gap ? top : bottom
      if (placement === 'bottom') y = bottom + height <= H - gap || top < gap ? bottom : top
      if (placement === 'left') x = left >= gap || right + width > W - gap ? left : right
      if (placement === 'right') x = right + width <= W - gap || left < gap ? right : left
      el.style.left = Math.max(gap, Math.min(x, W - width - gap)) + 'px'
      el.style.top = Math.max(gap, Math.min(y, H - height - gap)) + 'px'
      el.style.visibility = 'visible'
    }
    const outside = (event: Event) => {
      if (event.target instanceof Node && !a.contains(event.target) && !el.contains(event.target))
        latest.current()
    }
    const stack = bubbles.get(doc) ?? []
    bubbles.set(doc, stack)
    stack.push(el)
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.isComposing && !e.defaultPrevented && stack.at(-1) === el) {
        // An open native dialog inside a bubble owns Escape until it closes.
        const target = e.target instanceof win.Element ? e.target : doc.activeElement
        if (target?.closest('dialog[open]') !== el.closest('dialog[open]')) return
        e.preventDefault()
        latest.current()
      }
    }
    position()
    if (!tip) el.focus({ preventScroll: true })
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(position)
    observer?.observe(a)
    observer?.observe(el)
    win.addEventListener('resize', position)
    win.addEventListener('scroll', position, true)
    doc.addEventListener('pointerdown', outside, true)
    doc.addEventListener('focusin', outside, true)
    doc.addEventListener('keydown', escape)
    return () => {
      stack.splice(stack.lastIndexOf(el), 1)
      observer?.disconnect()
      win.removeEventListener('resize', position)
      win.removeEventListener('scroll', position, true)
      doc.removeEventListener('pointerdown', outside, true)
      doc.removeEventListener('focusin', outside, true)
      doc.removeEventListener('keydown', escape)
      if (el.isConnected && typeof el.hidePopover === 'function' && el.matches(':popover-open'))
        el.hidePopover()
    }
  }, [open, hostReady, tip, placement])
  const base = typeof children === 'string' ? <Button>{children}</Button> : children
  const original = base.props
  const attrs: AnchorProps = tip
    ? {
        'aria-describedby':
          [original['aria-describedby'], open ? id : undefined].filter(Boolean).join(' ') || undefined,
      }
    : {
        'aria-expanded': open,
        'aria-controls': open ? id : undefined,
        'aria-haspopup': 'dialog',
        onClick: (e) => {
          original.onClick?.(e)
          if (!e.defaultPrevented) setOpen(!open)
        },
      }
  const hovering = tip
    ? {
        onMouseEnter: () => {
          hovered.current = true
          clearLeave()
          setOpen(true)
        },
        onMouseLeave: () => {
          hovered.current = false
          clearLeave()
          leaveTimer.current = setTimeout(() => {
            if (!focused.current) setOpen(false)
          }, 140)
        },
      }
    : undefined
  return (
    <>
      <span
        ref={anchor}
        className="au-bubble-anchor"
        {...hovering}
        onFocus={
          tip
            ? () => {
                focused.current = true
                setOpen(true)
              }
            : undefined
        }
        onBlur={
          tip
            ? () => {
                focused.current = false
                if (!hovered.current) setOpen(false)
              }
            : undefined
        }
      >
        {React.cloneElement(base, attrs)}
      </span>
      {open && (
        <div
          role={tip ? 'tooltip' : 'dialog'}
          id={id}
          ref={layer}
          {...hovering}
          tabIndex={tip ? undefined : -1}
          aria-labelledby={tip ? undefined : id + '-title'}
          className={tip ? 'au-hint' : 'au-bubble'}
        >
          {!tip && (
            <div className="au-bubble-title">
              <strong id={id + '-title'}>{title ?? t('详情', 'Details')}</strong>
              <IconButton size="small" label={t('关闭', 'Close')} name="close" onClick={close} />
            </div>
          )}
          {content}
          {actions && (
            <div className="au-dialog-actions">
              <Button
                size="small"
                onClick={() => {
                  close()
                  actions.onCancel?.()
                }}
              >
                {actions.cancelText ?? t('取消', 'Cancel')}
              </Button>
              <Button
                size="small"
                variant="primary"
                onClick={() => {
                  close()
                  actions.onConfirm?.()
                }}
              >
                {actions.okText ?? t('确定', 'OK')}
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  )
}

export function Tooltip({ title, ...props }: TooltipProps) {
  return <Bubble {...props} content={title} tip />
}
export function Popover(props: PopoverProps) {
  return <Bubble {...props} />
}
export function Popconfirm(props: PopconfirmProps) {
  return <Bubble {...props} content={props.description} actions={props} />
}

export type FeedbackStatus = 'info' | 'success' | 'warning' | 'error'
export interface AlertProps {
  message: Content
  description?: Content
  type?: FeedbackStatus
  onClose?: () => void
  closable?: boolean
  className?: string
}
const icon = {
  info: 'info',
  success: 'check',
  warning: 'alert',
  error: 'close',
} as const
function Notice({
  message,
  description,
  type = 'info',
  closable,
  onClose,
  className,
  bodyRef,
  sourceRef,
}: AlertProps & { bodyRef?: React.Ref<HTMLDivElement>; sourceRef?: React.Ref<HTMLDivElement> }) {
  const { t } = useTheme()
  return (
    <div
      ref={sourceRef}
      role={type === 'error' || type === 'warning' ? 'alert' : 'status'}
      className={cx('au-notice', className)}
      data-status={type}
    >
      <span className="au-notice-mark" aria-hidden>
        <Icon name={icon[type]} size={16} />
      </span>
      <div ref={bodyRef}>
        {message}
        {description != null && <div className="au-notice-desc">{description}</div>}
      </div>
      {closable && <IconButton size="small" name="close" label={t('关闭', 'Close')} onClick={onClose} />}
    </div>
  )
}
export function Alert({ onClose, ...props }: AlertProps) {
  const [shown, set] = React.useState(true)
  const ref = useCompanionSignal<HTMLDivElement>(shown ? (props.type ?? 'info') : null)
  return shown ? (
    <Notice
      {...props}
      sourceRef={ref}
      onClose={() => {
        set(false)
        onClose?.()
      }}
    />
  ) : null
}
export interface ToastProps extends AlertProps, OpenState {
  /**
   * Time in milliseconds. Zero keeps the notice until dismissed. The time runs
   * while the notice is showing. Hovering, focusing or changing its content
   * starts the time over. Use a new key to repeat an identical message.
   */
  duration?: number
  trigger?: string
}
function TimedNotice({
  trigger,
  duration,
  open,
  defaultOpen,
  onOpenChange,
  onClose,
  closable = true,
  notification,
  ...props
}: ToastProps & { notification?: boolean }) {
  const [shown, setOpen] = useOpen({
    open,
    defaultOpen: defaultOpen ?? !trigger,
    onOpenChange,
  })
  const [over, setOver] = React.useState(false)
  const [focus, setFocus] = React.useState<Element | null>(null)
  const [room, setRoom] = React.useState(true)
  // Learn the document from the first in-place mount. A global document
  // can belong to the workspace instead of this notification's iframe.
  const [owner, setOwner] = React.useState<Document>()
  const modal = useTopModal(shown ? owner : undefined)
  const body = React.useRef<HTMLDivElement>(null)
  const host = React.useRef<HTMLDivElement | null>(null)
  // A visual notice may move inside a different modal. Its feedback still
  // belongs to the component or holder that produced it, not that modal.
  const anchor = useCompanionSignal<HTMLTemplateElement>(
    shown && room ? (props.type ?? 'info') : null,
    host,
  )
  const origin = React.useRef<HTMLElement | null>(null)
  const order = React.useRef(0)
  const leave = React.useRef<(() => void) | undefined>(undefined)
  const place = React.useCallback(
    (el: HTMLDivElement | null) => {
      leave.current?.()
      leave.current = undefined
      const previous = host.current
      host.current = el
      if (!el && previous && origin.current) {
        const target = origin.current
        const doc = previous.ownerDocument
        origin.current = null
        if (previous.contains(doc.activeElement)) {
          // Honour a focus move made by the host or a newly opened dialog.
          queueMicrotask(() => {
            if (!previous.isConnected && target.isConnected && doc.activeElement === doc.body)
              target.focus({ preventScroll: true })
          })
        }
      }
      // The dialog can leave the page in the very update that raised this
      // notice. Its release follows and moves the notice to what is left.
      if (!el || (modal && !el.isConnected)) return
      if (!modal) setOwner(el.ownerDocument)
      // Above the dialog and unaffected by its transform or overflow.
      if (modal && typeof el.showPopover === 'function') {
        el.setAttribute('popover', 'manual')
        if (!el.matches(':popover-open')) el.showPopover()
      }
      leave.current = enterStack(el, (order.current ||= nextOrder()), setRoom)
    },
    [modal],
  )
  const close = React.useRef<() => void>(() => {})
  React.useEffect(() => {
    close.current = () => {
      setOpen(false)
      onClose?.()
    }
  })
  const timeout = duration ?? (notification ? 5500 : 3000)
  const timer = React.useRef<
    | {
        id: ReturnType<typeof setTimeout>
        timeout: number
        content: string
        status?: FeedbackStatus
      }
    | undefined
  >(undefined)
  const stop = React.useCallback(() => {
    if (timer.current) clearTimeout(timer.current.id)
    timer.current = undefined
  }, [])
  React.useEffect(() => stop, [stop])
  // Moving to another surface or giving up the space takes the element away
  // from the pointer without a leave event. A hovered notice would stay forever.
  React.useEffect(() => {
    setOver(false)
    setFocus(null)
  }, [modal, room, shown])
  React.useEffect(() => {
    // Replacing a notice can remove its focused control without a blur event.
    if (focus && !focus.isConnected) {
      const target = origin.current
      origin.current = null
      setFocus(null)
      if (target?.isConnected && target.ownerDocument.activeElement === target.ownerDocument.body)
        target.focus({ preventScroll: true })
    }
  }, [focus, closable, props.message, props.description])
  React.useEffect(() => {
    if (!shown) order.current = 0
    if (!shown || !timeout || timeout < 0 || over || focus || !room) return stop()
    // A streaming parent can pass a new JSX object on every token. Compare the
    // committed content instead, so an unchanged message can still expire.
    const content = body.current?.textContent || body.current?.innerHTML || ''
    const current = timer.current
    if (
      current &&
      current.content === content &&
      current.timeout === timeout &&
      current.status === props.type
    )
      return
    stop()
    timer.current = {
      id: setTimeout(() => close.current(), timeout),
      timeout,
      content,
      status: props.type,
    }
  })
  return (
    <>
      {trigger && <Button onClick={() => setOpen(true)}>{trigger}</Button>}
      {shown && <template ref={anchor} />}
      {shown && (
        <NoticeSurface modal={modal}>
          <div
            ref={place}
            className={notification ? 'au-notification' : 'au-toast'}
            onMouseEnter={() => setOver(true)}
            onMouseLeave={() => setOver(false)}
            onFocus={(event) => {
              const from = event.relatedTarget
              const win = event.currentTarget.ownerDocument.defaultView
              if (win && from instanceof win.HTMLElement && !event.currentTarget.contains(from))
                origin.current = from
              setFocus(event.target)
            }}
            onBlur={(event) => {
              const to = event.relatedTarget
              const win = event.currentTarget.ownerDocument.defaultView
              if (win && to instanceof win.Node && event.currentTarget.contains(to)) return
              origin.current = null
              setFocus(null)
            }}
            onKeyDown={(event) => {
              if (
                !closable ||
                event.key !== 'Escape' ||
                event.defaultPrevented ||
                event.nativeEvent.isComposing
              )
                return
              event.stopPropagation()
              event.preventDefault()
              close.current()
            }}
          >
            <Notice {...props} bodyRef={body} closable={closable} onClose={() => close.current()} />
          </div>
        </NoticeSurface>
      )}
    </>
  )
}
export function Toast(props: ToastProps) {
  return <TimedNotice {...props} />
}
export function Notification(props: ToastProps) {
  return <TimedNotice {...props} notification />
}

function NoticeHolder({ queue }: { queue: ReturnType<typeof createNoticeQueue> }) {
  const notices = React.useSyncExternalStore(queue.subscribe, queue.read, queue.read)
  return (
    <>
      {notices.map(({ key, serial, options: { kind, ...props } }) => (
        <TimedNotice
          key={serial}
          {...props}
          open
          notification={kind !== 'toast'}
          onClose={() => queue.dismiss(key, serial)}
        />
      ))}
    </>
  )
}

const useDOMEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect

/** Render holder once. Commands are local to the calling component and stay stable across renders. */
export function useNotification({ maxCount = 5 }: UseNotificationOptions = {}): NotificationApi {
  const prefix = React.useId()
  const [queue] = React.useState(() => createNoticeQueue(prefix, maxCount))
  useDOMEffect(() => queue.mount(), [queue])
  useDOMEffect(() => queue.resize(maxCount), [queue, maxCount])
  return React.useMemo(() => ({ ...queue.commands, holder: <NoticeHolder queue={queue} /> }), [queue])
}

export interface SpinProps {
  label?: Content
  size?: number
}
export function Spin({ label, size = 20 }: SpinProps) {
  const { t } = useTheme()
  const ref = useCompanionSignal<HTMLSpanElement>('loading')
  return (
    <span
      ref={ref}
      role="status"
      className="au-spin"
      aria-label={label == null ? t('加载中', 'Loading') : undefined}
    >
      <span aria-hidden className="au-spin-ring" style={{ width: size, height: size }} />
      {label}
    </span>
  )
}
export function Skeleton({
  rows = 3,
  width = '100%',
  animated = true,
}: {
  rows?: number
  width?: React.CSSProperties['width']
  animated?: boolean
}) {
  const { t } = useTheme()
  return (
    <div
      role="status"
      aria-label={t('加载中', 'Loading')}
      className="au-skeleton"
      data-animated={animated}
      style={{ width }}
    >
      {Array.from({ length: Math.max(1, Math.min(100, rows)) }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  )
}
export interface ResultProps {
  status?: FeedbackStatus
  title: Content
  description?: Content
  extra?: Content
}
export function Result({ status = 'success', title, description, extra }: ResultProps) {
  const ref = useCompanionSignal<HTMLDivElement>(status)
  return (
    <div ref={ref} className="au-result" data-status={status}>
      <div className="au-result-medal">
        <ElementSeal size={64} />
        <span className="au-notice-mark">
          <Icon name={icon[status]} size={16} />
        </span>
      </div>
      <h3>{title}</h3>
      {description != null && <div>{description}</div>}
      {extra}
    </div>
  )
}
export function LoadingOverlay({
  loading = true,
  label,
  children,
}: {
  loading?: boolean
  label?: Content
  children?: Content
}) {
  const { t } = useTheme()
  const inert = React.useCallback(
    (el: HTMLDivElement | null) => {
      if (el) el.toggleAttribute('inert', loading)
    },
    [loading],
  )
  return (
    <div className="au-loading-overlay">
      <div ref={inert} aria-busy={loading}>
        {children}
      </div>
      {loading && (
        <div className="au-loading-veil">
          <Spin label={label ?? t('加载中', 'Loading')} />
        </div>
      )}
    </div>
  )
}
