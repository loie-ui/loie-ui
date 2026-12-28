'use client'

import {
  useEffect,
  useId,
  useRef,
  useState,
  type AriaAttributes,
  type CSSProperties,
  type Key,
  type KeyboardEvent,
  type ReactNode,
  type UIEventHandler,
} from 'react'
import { Button, IconButton } from './base'
import { notifyCompanionFrom } from './companion/events'
import { Progress } from './data'
import { Drawer } from './feedback'
import { useFormReset } from './form-reset'
import { Input } from './forms'
import { Icon } from './icon'
import { Breadcrumb, type BreadcrumbProps } from './navigation'
import { useTheme, type ComponentSize } from './provider'
import { useBreakpoint, breakpoints } from './responsive'
import { cx, useValue, type Option, type Control } from './utils'

interface EnterpriseStyle {
  className?: string
  style?: CSSProperties
  size?: ComponentSize
  'aria-label'?: string
}

export interface AppShellProps extends EnterpriseStyle {
  header?: ReactNode
  nav: ReactNode
  aside?: ReactNode
  children: ReactNode
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  mobileOpen?: boolean
  defaultMobileOpen?: boolean
  onMobileOpenChange?: (open: boolean) => void
}

/** The workspace stays mounted when the navigation switches presentation at md. */
export function AppShell({
  header,
  nav,
  aside,
  children,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  mobileOpen,
  defaultMobileOpen = false,
  onMobileOpenChange,
  size,
  className,
  style,
  'aria-label': label,
}: AppShellProps) {
  const theme = useTheme()
  const { t, dir } = theme
  const mobile = breakpoints[useBreakpoint('md')] < breakpoints.md
  const [folded, fold] = useValue(collapsed, defaultCollapsed, onCollapsedChange)
  const [open, show] = useValue(mobileOpen, defaultMobileOpen, onMobileOpenChange)
  const wasMobile = useRef(mobile)
  const id = useId()
  useEffect(() => {
    if (wasMobile.current && !mobile && open) show(false)
    wasMobile.current = mobile
  }, [mobile, open, show])
  const caption = label ?? t('主导航', 'Main navigation')
  const expanded = mobile ? open : !folded
  const direction = dir === 'rtl' ? 'right' : 'left'
  return (
    <div className={cx('au-shell', className)} style={style} data-size={size ?? theme.size}>
      <header className="au-shell-header">
        <IconButton
          size={size}
          name={mobile ? 'menu' : folded ? (dir === 'rtl' ? 'left' : 'right') : direction}
          label={
            mobile
              ? t('打开导航', 'Open navigation')
              : folded
                ? t('展开导航', 'Expand navigation')
                : t('收起导航', 'Collapse navigation')
          }
          aria-expanded={expanded}
          aria-controls={mobile && !open ? undefined : id}
          aria-haspopup={mobile ? 'dialog' : undefined}
          onClick={(event) => {
            if (mobile) {
              event.currentTarget.focus()
              show(true)
            } else fold(!folded)
          }}
        />
        {header}
      </header>
      <div className="au-shell-workspace">
        {mobile ? (
          <Drawer
            placement={direction}
            width="min(20rem, 88vw)"
            open={open}
            onOpenChange={show}
            title={caption}
          >
            <nav id={id} aria-label={caption}>
              {nav}
            </nav>
          </Drawer>
        ) : (
          <nav id={id} aria-label={caption} hidden={folded}>
            {nav}
          </nav>
        )}
        <main>{children}</main>
        {aside != null && <aside>{aside}</aside>}
      </div>
    </div>
  )
}

export interface PageHeaderProps extends EnterpriseStyle {
  title: ReactNode
  breadcrumbs?: BreadcrumbProps['items']
  description?: ReactNode
  actions?: ReactNode
  onBack?: () => void
  backLabel?: string
  level?: 1 | 2 | 3
}
export function PageHeader({
  title,
  breadcrumbs,
  description,
  actions,
  onBack,
  backLabel,
  level = 1,
  size,
  style,
  className,
  'aria-label': label,
}: PageHeaderProps) {
  const theme = useTheme()
  const Heading = level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3'
  return (
    <header
      className={cx('au-page-header', className)}
      aria-label={label}
      data-size={size ?? theme.size}
      style={style}
    >
      {!!breadcrumbs?.length && <Breadcrumb items={breadcrumbs} />}
      <div className="au-page-row">
        {onBack && (
          <IconButton
            size={size}
            name={theme.dir === 'rtl' ? 'right' : 'left'}
            onClick={() => onBack()}
            label={backLabel ?? theme.t('返回', 'Back')}
          />
        )}
        <div className="au-page-title">
          <Heading>{title}</Heading>
          {description != null && <div>{description}</div>}
        </div>
        {actions != null && <div className="au-admin-actions">{actions}</div>}
      </div>
    </header>
  )
}

export interface TableToolbarProps<K extends Key = Key> extends EnterpriseStyle {
  filters?: readonly { key: string; label: string }[]
  /** Issue a single refresh for page 1 with this filter removed. */
  onRemoveFilter?: (key: string, page: 1) => void
  onClearFilters?: (page: 1) => void
  /** Supply the full cross-page selection, including keys outside the visible page. */
  selectedKeys?: readonly K[]
  onClearSelection?: () => void
  actions?: ReactNode | ((keys: readonly K[]) => ReactNode)
  children?: ReactNode
}

function moveToolbar(event: KeyboardEvent<HTMLDivElement>, rtl: boolean) {
  const target = event.target
  if (
    event.defaultPrevented ||
    !(target instanceof HTMLElement) ||
    !target.matches('button,a[href]') ||
    target.closest('[role=toolbar]') !== event.currentTarget
  )
    return
  const { key } = event
  if (!['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(key)) return
  const controls = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('button:enabled,a[href]'),
  ).filter(
    (el) =>
      el.closest('[role=toolbar]') === event.currentTarget &&
      !el.closest('[hidden],[inert],[aria-disabled=true]'),
  )
  const index = controls.indexOf(target)
  if (index < 0) return
  const step = (key === 'ArrowLeft') !== rtl ? -1 : 1
  event.preventDefault()
  controls[
    key === 'Home'
      ? 0
      : key === 'End'
        ? controls.length - 1
        : (index + step + controls.length) % controls.length
  ].focus()
}

export function TableToolbar<K extends Key = Key>({
  filters = [],
  selectedKeys = [],
  onClearSelection,
  onRemoveFilter,
  onClearFilters,
  actions,
  children,
  className,
  size,
  style,
  'aria-label': label,
}: TableToolbarProps<K>) {
  const theme = useTheme()
  const { t, number, dir } = theme
  const keys = [...new Set(selectedKeys)]
  return (
    <div
      role="toolbar"
      aria-label={label ?? t('表格操作', 'Table actions')}
      data-size={size ?? theme.size}
      className={cx('au-table-tools', className)}
      style={style}
      onKeyDown={(e) => moveToolbar(e, dir === 'rtl')}
    >
      {children}
      {!!filters.length && <Icon name="filter" />}
      {filters.map((filter) => (
        <span key={filter.key} className="au-admin-chip">
          <span>{filter.label}</span>
          {onRemoveFilter && (
            <button
              type="button"
              aria-label={t('移除筛选', 'Remove filter') + ' ' + filter.label}
              onClick={() => onRemoveFilter(filter.key, 1)}
            >
              <Icon name="close" size={13} />
            </button>
          )}
        </span>
      ))}
      {!!filters.length && onClearFilters && (
        <Button size={size} variant="text" onClick={() => onClearFilters(1)}>
          {t('清空筛选', 'Clear filters')}
        </Button>
      )}
      <span className="au-selected-count" role="status">
        {!!keys.length && (
          <>
            {t('已选', 'Selected')} {number(keys.length)}
          </>
        )}
      </span>
      {!!keys.length && onClearSelection && (
        <Button size={size} variant="text" onClick={() => onClearSelection()}>
          {t('清空选择', 'Clear selection')}
        </Button>
      )}
      {actions != null && (
        <div className="au-admin-actions">{typeof actions === 'function' ? actions(keys) : actions}</div>
      )}
    </div>
  )
}

export interface UploadQueueItem {
  /** A stable, unique ID independent of the filename. */
  id: string
  name: string
  /** Increment when starting a retry, before dispatching any new progress. */
  attempt: number
  status: 'queued' | 'uploading' | 'success' | 'error' | 'canceled'
  progress?: number
  error?: string
}
export type UploadQueueUpdate = Pick<UploadQueueItem, 'id' | 'attempt' | 'status' | 'progress' | 'error'>

/** Apply host transport updates by ID and attempt. Terminal attempts are immutable. */
export function updateUploadQueue(
  items: readonly UploadQueueItem[],
  event: UploadQueueUpdate,
): UploadQueueItem[] {
  return items.map((item) => {
    if (
      item.id !== event.id ||
      item.attempt !== event.attempt ||
      !['queued', 'uploading'].includes(item.status) ||
      event.status === 'queued'
    )
      return item
    const previous = Number.isFinite(item.progress) ? item.progress : undefined
    const progress =
      event.status === 'success'
        ? 100
        : Number.isFinite(event.progress)
          ? Math.min(100, Math.max(0, previous ?? 0, event.progress ?? 0))
          : previous
    return {
      ...item,
      status: event.status,
      progress,
      error: event.status === 'error' ? event.error : undefined,
    }
  })
}
type UploadAction = (id: string, attempt: number) => void

// A file selection, a historical completed row and 100% progress do not
// confirm a successful transfer. Only accept a terminal transition from
// an attempt that was pending in the previous committed queue.
function useUploadFeedback(items: readonly UploadQueueItem[]) {
  const host = useRef<HTMLDivElement>(null)
  const pending = useRef<Map<string, number> | null>(null)
  useEffect(() => {
    const next = new Map<string, number>()
    let outcome: 'upload' | 'error' | undefined
    for (const { id, status, attempt } of items) {
      if (status === 'queued' || status === 'uploading') next.set(id, attempt)
      else if (pending.current?.get(id) === attempt) {
        if (status === 'error') outcome = 'error'
        else if (status === 'success') outcome ??= 'upload'
      }
    }
    pending.current = next
    if (outcome && host.current) notifyCompanionFrom(host.current, outcome)
  }, [items])
  return host
}

export interface UploadQueueProps extends EnterpriseStyle {
  items: readonly UploadQueueItem[]
  accept?: string
  multiple?: boolean
  disabled?: boolean
  /** The host creates IDs, owns requests and aborts them on cancellation. */
  onAdd?: (files: File[]) => void
  onCancel?: UploadAction
  onRetry?: UploadAction
  onRemove?: UploadAction
}
export function UploadQueue({
  items,
  accept,
  multiple = true,
  disabled,
  onAdd,
  onCancel,
  onRetry,
  onRemove,
  size,
  style,
  className,
  'aria-label': label,
}: UploadQueueProps) {
  const theme = useTheme()
  const { t } = theme
  const host = useUploadFeedback(items)
  const picker = useRef<HTMLInputElement>(null)
  const captions = {
    queued: t('等待上传', 'Queued'),
    uploading: t('上传中', 'Uploading'),
    success: t('已上传', 'Uploaded'),
    error: t('上传失败', 'Upload failed'),
    canceled: t('已取消', 'Canceled'),
  }
  return (
    <div
      ref={host}
      role="group"
      aria-label={label ?? t('上传队列', 'Upload queue')}
      className={cx('au-upload-queue', className)}
      style={style}
      data-size={size ?? theme.size}
    >
      {onAdd && (
        <>
          <input
            hidden
            disabled={disabled}
            type="file"
            ref={picker}
            accept={accept}
            multiple={multiple}
            aria-label={t('选择文件', 'Choose files')}
            onChange={(e) => {
              const files = Array.from(e.currentTarget.files ?? [])
              e.currentTarget.value = ''
              if (files.length) onAdd(files)
            }}
          />
          <Button
            icon={<Icon name="upload" />}
            disabled={disabled}
            size={size}
            onClick={() => picker.current?.click()}
          >
            {t('添加文件', 'Add files')}
          </Button>
        </>
      )}
      <ul>
        {items.map(({ id, name, attempt, status, progress, error }, index) => {
          const transferring = status === 'queued' || status === 'uploading'
          const action = (text: string, handler: UploadAction) => (
            <Button
              variant="ghost"
              disabled={disabled}
              size={size}
              aria-label={text + ' ' + name + ' ' + theme.number(index + 1)}
              onClick={() => handler(id, attempt)}
            >
              {text}
            </Button>
          )
          return (
            <li key={id} data-status={status}>
              <Icon name="file" />
              <div className="au-queue-info">
                <strong>{name}</strong>
                <span role="status">
                  {captions[status]}
                  {status === 'error' && error && ' · ' + error}
                </span>
                {status === 'uploading' && <Progress label={name} percent={progress} />}
              </div>
              <div className="au-admin-actions">
                {transferring && onCancel && action(t('取消', 'Cancel'), onCancel)}
                {(status === 'error' || status === 'canceled') &&
                  onRetry &&
                  action(t('重试', 'Retry'), onRetry)}
                {!transferring && onRemove && action(t('移除', 'Remove'), onRemove)}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

interface TextFieldStyle
  extends EnterpriseStyle, Pick<AriaAttributes, 'aria-labelledby' | 'aria-describedby' | 'aria-invalid'> {
  id?: string
  name?: string
  form?: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
}

function useTextField(reset: () => void, form?: string) {
  const field = useRef<HTMLInputElement>(null)
  const composing = useRef(false)
  useFormReset(
    field,
    () => {
      composing.current = false
      reset()
    },
    form,
  )
  return { field, composing }
}

export interface TagsInputProps extends TextFieldStyle {
  value?: readonly string[]
  defaultValue?: readonly string[]
  onChange?: (tags: string[]) => void
}
const separators = /[,，;；、\n\r\t]+/u
const cleanTags = (tags: readonly string[]) => [...new Set(tags.map((v) => v.trim()).filter(Boolean))]

/** Enter and punctuation commit a draft. FormData contains one entry per committed tag. */
export function TagsInput({
  value,
  defaultValue = [],
  onChange,
  name,
  form,
  disabled,
  required,
  size,
  style,
  className,
  placeholder,
  ...aria
}: TagsInputProps) {
  const theme = useTheme()
  const { t } = theme
  const [local, setLocal] = useState(defaultValue)
  const tags = cleanTags(value ?? local)
  const [draft, edit] = useState('')
  const { field, composing } = useTextField(() => {
    setLocal(defaultValue)
    edit('')
  }, form)
  function change(next: string[]) {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  function commit(raw: string) {
    const next = cleanTags([...tags, ...raw.split(separators)])
    if (next.length !== tags.length) change(next)
    edit('')
  }
  useEffect(() => {
    field.current?.setCustomValidity(
      required && !tags.length ? t('请先确认标签', 'Confirm a tag first') : '',
    )
  }, [required, tags.length, t, field])
  return (
    <div
      data-size={size ?? theme.size}
      className={cx('au-inline-input au-tag-entry', className)}
      style={style}
    >
      {tags.map((tag) => (
        <span className="au-admin-chip" key={tag}>
          <span>{tag}</span>
          {name && <input disabled={disabled} type="hidden" form={form} name={name} value={tag} />}
          <button
            type="button"
            aria-label={t('移除标签', 'Remove tag') + ' ' + tag}
            disabled={disabled}
            onClick={() => {
              change(tags.filter((v) => v !== tag))
              field.current?.focus()
            }}
          >
            <Icon name="close" size={13} />
          </button>
        </span>
      ))}
      <input
        {...aria}
        ref={field}
        form={form}
        value={draft}
        disabled={disabled}
        required={required && !tags.length}
        aria-label={aria['aria-label'] ?? (aria['aria-labelledby'] ? undefined : t('标签', 'Tags'))}
        placeholder={placeholder ?? t('输入后按回车', 'Press Enter to add')}
        onChange={(e) => {
          const next = e.currentTarget.value
          // Some mobile keyboards submit punctuation without a keydown.
          if (!composing.current && /[,，;；、]$/u.test(next)) commit(next)
          else edit(next)
        }}
        onCompositionStart={() => {
          composing.current = true
        }}
        onCompositionEnd={() => {
          composing.current = false
        }}
        onPaste={(e) => {
          const text = e.clipboardData.getData('text')
          if (composing.current || !separators.test(text)) return
          e.preventDefault()
          const { selectionStart, selectionEnd } = e.currentTarget
          commit(
            draft.slice(0, selectionStart ?? draft.length) +
              text +
              draft.slice(selectionEnd ?? draft.length),
          )
        }}
        onKeyDown={(e) => {
          if (composing.current || e.nativeEvent.isComposing || e.keyCode === 229) return
          if ((e.key === 'Enter' && draft) || /^[,，;；、]$/u.test(e.key)) {
            e.preventDefault()
            commit(draft)
          } else if (e.key === 'Backspace' && !draft && tags.length && !e.repeat) {
            e.preventDefault()
            change(tags.slice(0, -1))
          }
        }}
      />
    </div>
  )
}

export interface MentionsProps extends TextFieldStyle, Control<string> {
  options: readonly Option[]
  onMention?: (option: Option) => void
}

/** A single-line combobox. Insert the option value at the caret, preserving surrounding text. */
export function Mentions({
  options,
  value,
  defaultValue = '',
  onChange,
  onMention,
  size,
  style,
  className,
  placeholder,
  disabled,
  form,
  ...aria
}: MentionsProps) {
  const theme = useTheme()
  const { t } = theme
  const [local, setLocal] = useState(defaultValue)
  const text = value ?? local
  const [caret, move] = useState(-1)
  const [index, highlight] = useState(0)
  const afterInsert = useRef<{ text: string; pos: number } | null>(null)
  const { field, composing } = useTextField(() => {
    setLocal(defaultValue)
    move(-1)
  }, form)
  const id = useId()
  const match =
    caret >= 0 && caret <= text.length && !disabled
      ? text
          .slice(0, caret)
          .match(/(?:^|[\s(（，。,:：!?！？、\p{Script=Han}])@([^@\s，。,:：()!?！？、]*)$/u)
      : null
  const query = match?.[1].toLowerCase()
  const choices =
    query === undefined
      ? []
      : options.filter(
          (o) => !o.disabled && [o.label, o.value].some((v) => v.toLowerCase().includes(query)),
        )
  const active = Math.min(index, choices.length - 1)
  const open = active >= 0
  const activeId = open ? id + '-' + active : undefined
  const selected = useRef<HTMLLIElement>(null)
  useEffect(() => {
    selected.current?.scrollIntoView?.({ block: 'nearest' })
  }, [activeId, query])
  useEffect(() => {
    const pending = afterInsert.current
    if (pending && pending.text === text) field.current?.setSelectionRange(pending.pos, pending.pos)
    afterInsert.current = null
  })
  function change(next: string) {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  function search(input: HTMLInputElement) {
    move(
      composing.current || input.selectionStart !== input.selectionEnd
        ? -1
        : (input.selectionStart ?? -1),
    )
    highlight(0)
  }
  function insert(option: Option) {
    if (!match) return
    const tail = text.slice(caret)
    const prefix =
      text.slice(0, caret - match[1].length) +
      option.value +
      (/^[\s，。,:：;；!?！？、）)]/u.test(tail) ? '' : ' ')
    const next = prefix + tail
    afterInsert.current = { text: next, pos: prefix.length }
    move(-1)
    change(next)
    field.current?.focus()
    onMention?.(option)
  }
  return (
    <div className={cx('au-mentions', className)} style={style} data-size={size ?? theme.size}>
      <Input
        {...aria}
        ref={field}
        form={form}
        disabled={disabled}
        role="combobox"
        autoComplete="off"
        aria-label={aria['aria-label'] ?? (aria['aria-labelledby'] ? undefined : t('提及', 'Mentions'))}
        placeholder={placeholder ?? t('输入 @ 提及成员', 'Type @ to mention someone')}
        aria-expanded={open}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        aria-controls={open ? id : undefined}
        value={text}
        onChange={(e) => {
          search(e.currentTarget)
          change(e.currentTarget.value)
        }}
        onClick={(e) => search(e.currentTarget)}
        onBlur={() => move(-1)}
        onCompositionStart={() => {
          composing.current = true
          move(-1)
        }}
        onCompositionEnd={(e) => {
          composing.current = false
          search(e.currentTarget)
        }}
        onKeyUp={(e) => {
          if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) search(e.currentTarget)
        }}
        onKeyDown={(e) => {
          if (!open || composing.current || e.nativeEvent.isComposing || e.keyCode === 229) return
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            highlight((active + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length)
          } else if (e.key === 'Enter') {
            e.preventDefault()
            insert(choices[active])
          } else if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            move(-1)
          }
        }}
      />
      {open && (
        <ul id={id} aria-label={t('提及候选', 'Mention suggestions')} role="listbox">
          {choices.map((option, i) => (
            <li
              key={option.value}
              ref={i === active ? selected : undefined}
              role="option"
              id={id + '-' + i}
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insert(option)}
            >
              <span>{option.label}</span>
              <small>@{option.value}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export interface ScrollAreaProps extends EnterpriseStyle {
  height?: CSSProperties['height']
  children: ReactNode
  onScroll?: UIEventHandler<HTMLDivElement>
}
/** Edge shadows update when either the viewport or its contents resize. */
export function ScrollArea({
  height = 240,
  children,
  onScroll,
  size,
  style,
  className,
  'aria-label': label,
}: ScrollAreaProps) {
  const theme = useTheme()
  const view = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState(0)
  function measure() {
    const el = view.current
    if (el)
      setEdges(
        (el.scrollTop > 1 ? 1 : 0) | (el.scrollTop + el.clientHeight < el.scrollHeight - 1 ? 2 : 0),
      )
  }
  useEffect(() => {
    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(view.current!)
    observer.observe(inner.current!)
    return () => observer.disconnect()
  }, [height, children])
  return (
    <div
      data-size={size ?? theme.size}
      className={cx('au-scroll-area', className)}
      style={{ height, ...style }}
      data-top={!!(edges & 1)}
      data-bottom={!!(edges & 2)}
    >
      <div
        role="region"
        aria-label={label ?? theme.t('滚动区域', 'Scrollable area')}
        ref={view}
        tabIndex={0}
        onScroll={(e) => {
          measure()
          onScroll?.(e)
        }}
      >
        <div ref={inner}>{children}</div>
      </div>
    </div>
  )
}

export interface VirtualListProps<T> extends EnterpriseStyle {
  items: readonly T[]
  itemKey: (item: T, index: number) => Key
  renderItem: (item: T, index: number) => ReactNode
  /** Exact row and viewport heights in CSS pixels. */
  rowHeight?: number
  height?: number
  overscan?: number
  onActivate?: (item: T, index: number) => void
}

/** Fixed-height options. Keep rendered content non-interactive and use onActivate for Enter/click. */
export function VirtualList<T>({
  items,
  itemKey,
  renderItem,
  rowHeight = 44,
  height = 264,
  overscan = 4,
  onActivate,
  size,
  style,
  className,
  'aria-label': label,
}: VirtualListProps<T>) {
  const theme = useTheme()
  const id = useId()
  const [offset, scroll] = useState(0)
  const [cursor, select] = useState(0)
  const view = useRef<HTMLDivElement>(null)
  const row = Number.isFinite(rowHeight) && rowHeight > 0 ? rowHeight : 44
  const viewport = Number.isFinite(height) && height > 0 ? height : 264
  const buffer = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 4
  const total = items.length * row
  const top = Math.min(Math.max(0, total - viewport), Math.max(0, offset))
  const first = Math.floor(top / row)
  const start = Math.max(0, first - buffer)
  const end = Math.min(items.length, Math.ceil((top + viewport) / row) + buffer)
  const active = Math.min(cursor, items.length - 1)
  const visible = active >= first && active * row < top + viewport
  useEffect(() => {
    if (offset !== top) {
      scroll(top)
      if (view.current) view.current.scrollTop = top
    }
    if (cursor >= items.length) select(Math.max(0, items.length - 1))
  }, [cursor, items.length, offset, top])
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    if (!items.length || e.defaultPrevented) return
    const current = visible ? active : first
    const page = Math.max(1, Math.floor(viewport / row))
    const targets: Record<string, number> = {
      ArrowDown: current + 1,
      ArrowUp: current - 1,
      PageDown: current + page,
      PageUp: current - page,
      Home: 0,
      End: items.length - 1,
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      select(current)
      onActivate?.(items[current], current)
      return
    }
    if (!Object.hasOwn(targets, e.key)) return
    e.preventDefault()
    const next = Math.max(0, Math.min(items.length - 1, targets[e.key]))
    const position = Math.max(0, Math.min(next * row, Math.max(top, (next + 1) * row - viewport)))
    select(next)
    e.currentTarget.scrollTop = position
    scroll(position)
  }
  return (
    <div
      role="listbox"
      ref={view}
      tabIndex={0}
      aria-label={label ?? theme.t('虚拟列表', 'Virtual list')}
      aria-activedescendant={visible ? id + '-' + active : undefined}
      data-size={size ?? theme.size}
      className={cx('au-virtual-list', className)}
      style={{ ...style, height: viewport }}
      onScroll={(e) => scroll(e.currentTarget.scrollTop)}
      onKeyDown={navigate}
    >
      <div role="presentation" style={{ height: total, position: 'relative' }}>
        {items.slice(start, end).map((item, i) => {
          const index = start + i
          return (
            <div
              role="option"
              id={id + '-' + index}
              key={itemKey(item, index)}
              aria-selected={index === active}
              aria-posinset={index + 1}
              aria-setsize={items.length}
              style={{ height: row, top: index * row }}
              onClick={() => {
                view.current?.focus({ preventScroll: true })
                select(index)
                onActivate?.(item, index)
              }}
            >
              {renderItem(item, index)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
