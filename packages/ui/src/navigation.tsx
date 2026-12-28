import {
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  type CSSProperties,
} from 'react'
import { Icon } from './icon'
import { useTheme } from './provider'
import { ParentDialogReady } from './layer-context'
import { enterModal } from './notice-layer'
import { cx, useValue, type Control, type Option } from './utils'

interface NavigationStyle {
  'aria-label'?: string
  className?: string
  style?: CSSProperties
}

interface ChoiceNavigation extends NavigationStyle, Control<string> {
  items: readonly Option[]
}

/** Where the keyboard enters. Falls back to the first entry that can be used. */
function selectedIndex(items: readonly Option[], value: string | undefined) {
  const index = items.findIndex((item) => !item.disabled && item.value === value)
  return index < 0 ? items.findIndex((item) => !item.disabled) : index
}

// Roving keyboard focus skips disabled options and works if all options are disabled.
function nextIndex(
  items: readonly Option[],
  index: number,
  key: string,
  vertical: boolean,
  rtl: boolean,
) {
  const enabled = items.map((item, i) => (item.disabled ? -1 : i)).filter((i) => i !== -1)
  if (!enabled.length) return -1
  if (key === 'Home') return enabled[0]
  if (key === 'End') return enabled[enabled.length - 1]
  const previous = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
  const next = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
  if (key !== previous && key !== next) return -1
  const current = enabled.indexOf(index)
  if (current === -1) return key === next ? enabled[0] : enabled[enabled.length - 1]
  return enabled[(current + (key === next ? 1 : -1) + enabled.length) % enabled.length]
}

function useChoices(items: readonly Option[], control: Control<string>, selectFirst = false) {
  const { dir } = useTheme()
  const [value, set] = useValue(
    control.value,
    control.defaultValue ?? items.find((i) => !i.disabled)?.value,
  )
  const index = selectedIndex(items, value)
  // Only uncontrolled tabs fall back to an available panel when items change.
  // Keep undefined distinct from a legitimate option whose value is ''.
  const chosen = selectFirst ? index : items.findIndex((item) => item.value === value)
  const choose = (i: number) => {
    if (!items[i] || items[i].disabled || i === chosen) return
    set(items[i].value)
    control.onChange?.(items[i].value)
  }
  const move = (
    event: KeyboardEvent<HTMLButtonElement>,
    at: number,
    vertical = false,
    activate = true,
  ) => {
    const n = nextIndex(items, at, event.key, vertical, dir === 'rtl')
    if (n === -1 || event.altKey || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    event.currentTarget.parentElement?.querySelectorAll('button')[n]?.focus()
    if (activate) choose(n)
  }
  return { index, chosen, choose, move }
}

export interface BreadcrumbProps extends NavigationStyle {
  items: readonly { label: string; href?: string; onClick?: () => void }[]
  separator?: ReactNode
}

function safeLink(value: string) {
  // Limit protocols even when paths originate from remote content.
  try {
    return ['http:', 'https:'].includes(new URL(value, 'https://local.invalid/').protocol)
  } catch {
    return false
  }
}

export function Breadcrumb({ items, separator, className, style, 'aria-label': label }: BreadcrumbProps) {
  const { t } = useTheme()
  return (
    <nav
      className={cx('au-crumbs', className)}
      style={style}
      aria-label={label ?? t('面包屑', 'Breadcrumb')}
    >
      <ol>
        {items.map(({ label: caption, href, onClick }, i) => {
          const current = i === items.length - 1
          return (
            <li key={i}>
              {i > 0 && (
                <span className="au-crumb-separator" aria-hidden="true">
                  {separator ?? <Icon name="right" size={13} />}
                </span>
              )}
              {current ? (
                <span aria-current="page">{caption}</span>
              ) : href && safeLink(href) ? (
                <a href={href} onClick={onClick}>
                  {caption}
                </a>
              ) : onClick ? (
                <button type="button" onClick={onClick}>
                  {caption}
                </button>
              ) : (
                <span>{caption}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export interface TabsProps extends ChoiceNavigation {
  variant?: 'line' | 'card' | 'pill'
  position?: 'top' | 'left'
  /** While loading, keep the current panel if available, otherwise announce progress. */
  loading?: boolean
  /** Use a stable, unique value for each tab, including when reordering tabs. */
  items: readonly (Option & { children?: ReactNode })[]
  /** By default inactive panels stay mounted to preserve form input. */
  destroyInactive?: boolean
}

export function Tabs({
  variant = 'line',
  position = 'top',
  loading = false,
  items,
  className,
  style,
  destroyInactive = false,
  'aria-label': label,
  ...control
}: TabsProps) {
  const { t } = useTheme()
  const { index, chosen, choose, move } = useChoices(items, control, control.value === undefined)
  const id = useId()
  const entry = useRef<HTMLButtonElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const focused = useRef<HTMLElement | null>(null)
  // While a controlled parent is deciding whether to accept a move, Shift+Tab
  // should leave the tablist instead of stopping at the previous selection.
  const [focusedKey, setFocusedKey] = useState<string>()
  const roving = items.findIndex((item) => !item.disabled && item.value === focusedKey)
  const stop = roving < 0 ? index : roving
  const remember = (event: FocusEvent<HTMLElement>, key?: string) => {
    focused.current = event.currentTarget
    setFocusedKey(key)
  }
  // Move focus only if a tab or panel that had it was removed, hidden or disabled.
  // An asynchronous response must never steal focus from another control.
  useEffect(() => {
    const part = focused.current
    if (!part || (part.isConnected && !part.hidden && !part.matches(':disabled'))) return
    focused.current = null
    const doc = part.ownerDocument
    if (doc.activeElement === doc.body || part.contains(doc.activeElement))
      (entry.current ?? content.current)?.focus({ preventScroll: true })
  })
  return (
    <div
      data-variant={variant}
      data-position={position}
      className={cx('au-tabs', className)}
      style={style}
      onBlur={() => {
        setFocusedKey(undefined)
        const part = focused.current
        if (part?.isConnected && !part.hidden && !part.matches(':disabled')) focused.current = null
      }}
    >
      {items.length > 0 && (
        <div
          className="au-tablist"
          role="tablist"
          aria-busy={loading || undefined}
          aria-describedby={chosen < 0 ? id + '-status' : undefined}
          aria-orientation={position === 'left' ? 'vertical' : 'horizontal'}
          aria-label={label ?? t('选项卡', 'Tabs')}
        >
          {items.map((item, i) => (
            <button
              role="tab"
              id={id + '-tab-' + i}
              key={item.value}
              ref={i === index ? entry : undefined}
              aria-selected={i === chosen}
              aria-controls={id + '-panel-' + i}
              tabIndex={i === stop ? 0 : -1}
              type="button"
              disabled={item.disabled}
              onFocus={(event) => remember(event, item.value)}
              onClick={() => choose(i)}
              onKeyDown={(e) => move(e, i, position === 'left')}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      {items.map((item, i) => (
        <div
          role="tabpanel"
          key={item.value}
          ref={i === chosen ? content : undefined}
          hidden={i !== chosen}
          id={id + '-panel-' + i}
          tabIndex={i === chosen ? 0 : -1}
          aria-labelledby={id + '-tab-' + i}
          onFocus={remember}
        >
          {(!destroyInactive || i === chosen) && item.children}
        </div>
      ))}
      {chosen < 0 && (
        <div
          id={id + '-status'}
          className="au-tabs-status"
          ref={content}
          role="status"
          tabIndex={-1}
          onFocus={remember}
        >
          {loading
            ? t('加载中', 'Loading')
            : control.value !== undefined
              ? t('没有匹配的内容', 'No matching content')
              : t('暂无可用选项卡', 'No available tabs')}
        </div>
      )}
    </div>
  )
}

export interface MenuProps extends ChoiceNavigation {
  orientation?: 'vertical' | 'horizontal'
}

export function Menu({
  items,
  orientation = 'vertical',
  className,
  style,
  'aria-label': label,
  ...control
}: MenuProps) {
  const { t } = useTheme()
  const { chosen, choose, move } = useChoices(items, control)
  return (
    <nav
      className={cx('au-menu', className)}
      style={style}
      aria-label={label ?? t('菜单', 'Menu')}
      data-direction={orientation}
    >
      {items.map((item, i) => (
        <button
          type="button"
          key={item.value}
          disabled={item.disabled}
          // The current route may well be missing from this menu.
          aria-current={i === chosen ? 'page' : undefined}
          onClick={() => choose(i)}
          onKeyDown={(e) => move(e, i, orientation === 'vertical')}
        >
          {item.label}
        </button>
      ))}
    </nav>
  )
}

export interface StepsProps extends ChoiceNavigation {
  items: readonly (Option & { description?: ReactNode })[]
  orientation?: 'horizontal' | 'vertical'
}

export function Steps({
  items,
  orientation = 'horizontal',
  className,
  style,
  'aria-label': label,
  ...control
}: StepsProps) {
  const { t, number } = useTheme()
  const { chosen, choose, move } = useChoices(items, control)
  return (
    <nav
      className={cx('au-steps', className)}
      style={style}
      aria-label={label ?? t('步骤', 'Steps')}
      data-direction={orientation}
    >
      {items.map((item, i) => (
        <button
          type="button"
          key={item.value}
          disabled={item.disabled}
          data-completed={i < chosen || undefined}
          aria-current={i === chosen ? 'step' : undefined}
          onClick={() => choose(i)}
          onKeyDown={(e) => move(e, i, orientation === 'vertical')}
        >
          <span className="au-step-number">
            {i < chosen ? <Icon name="check" size={15} /> : number(i + 1)}
          </span>
          <span>
            {item.label}
            {item.description != null && <small>{item.description}</small>}
          </span>
        </button>
      ))}
    </nav>
  )
}

export interface SegmentedProps extends NavigationStyle, Control<string> {
  options: readonly Option[]
}

export function Segmented({
  options,
  className,
  style,
  'aria-label': label,
  ...control
}: SegmentedProps) {
  const { t } = useTheme()
  const { index, chosen, choose, move } = useChoices(options, control)
  return (
    <div
      className={cx('au-segmented', className)}
      style={style}
      role="radiogroup"
      aria-label={label ?? t('视图', 'View')}
    >
      {options.map((item, i) => (
        <button
          type="button"
          key={item.value}
          disabled={item.disabled}
          role="radio"
          tabIndex={i === index ? 0 : -1}
          aria-checked={i === chosen}
          onClick={() => choose(i)}
          onKeyDown={(e) => move(e, i, e.key === 'ArrowUp' || e.key === 'ArrowDown')}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

export interface PaginationProps extends NavigationStyle, Control<number> {
  /** Total number of records. Page numbers are one-based. */
  total: number
  pageSize?: number
}

export function Pagination({
  total,
  pageSize = 10,
  className,
  style,
  'aria-label': label,
  value,
  defaultValue,
  onChange,
}: PaginationProps) {
  const { t, number } = useTheme()
  const [current, set] = useValue(value, defaultValue ?? 1, onChange)
  const count = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0
  const size = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 10
  const pages = Math.max(1, Math.ceil(count / size))
  const page = Number.isFinite(current) ? Math.min(pages, Math.max(1, Math.trunc(current))) : 1
  const span = Math.min(5, pages)
  const first = Math.max(1, Math.min(page - 2, pages - span + 1))
  const render = (n: number) => (
    <button
      type="button"
      key={n}
      disabled={!count}
      aria-current={n === page ? 'page' : undefined}
      aria-label={t('第 {page} 页', 'Page {page}').replace('{page}', number(n))}
      onClick={() => {
        if (page !== n) set(n)
      }}
    >
      {number(n)}
    </button>
  )
  return (
    <nav
      className={cx('au-pagination', className)}
      style={style}
      aria-label={label ?? t('分页', 'Pagination')}
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => set(page - 1)}
        aria-label={t('上一页', 'Previous page')}
      >
        <Icon name="left" size={15} />
      </button>
      {first > 1 && render(1)}
      {first > 2 && <span>…</span>}
      {Array.from({ length: span }, (_, i) => render(first + i))}
      {first + span < pages && <span>…</span>}
      {first + span <= pages && render(pages)}
      <button
        type="button"
        disabled={page >= pages}
        onClick={() => set(page + 1)}
        aria-label={t('下一页', 'Next page')}
      >
        <Icon name="right" size={15} />
      </button>
    </nav>
  )
}

export interface DropdownProps extends ChoiceNavigation {
  trigger?: ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
}

export function Dropdown({
  items,
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  className,
  style,
  'aria-label': label,
  ...control
}: DropdownProps) {
  const { t, dir } = useTheme()
  const id = useId()
  const hostReady = useContext(ParentDialogReady)
  const [expanded, setExpanded] = useValue(open, defaultOpen ?? false, onOpenChange)
  const [value, setValue] = useValue(control.value, control.defaultValue ?? '', control.onChange)
  const blocked = !!disabled || !items.some((i) => !i.disabled)
  const shown = expanded && !blocked
  const startAtEnd = useRef(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const index = selectedIndex(items, value)
  const onDismiss = useRef(setExpanded)
  onDismiss.current = setExpanded
  useEffect(() => {
    if (!shown || !hostReady || !root.current || !panel.current) return
    const node = root.current
    const menu = panel.current
    const doc = node.ownerDocument
    const win = doc.defaultView!
    const options = menu.querySelectorAll('button:not([disabled])')
    const target = startAtEnd.current
      ? options[options.length - 1]
      : (menu.querySelector('button[aria-checked="true"]') ?? options[0])
    startAtEnd.current = false
    // A table cell or a scrolling panel must not clip the menu.
    if (typeof menu.showPopover === 'function') {
      menu.setAttribute('popover', 'manual')
      menu.showPopover()
    }
    function place() {
      const rect = node.getBoundingClientRect()
      const view = win.visualViewport
      const x = view?.offsetLeft ?? 0,
        y = view?.offsetTop ?? 0,
        width = view?.width ?? win.innerWidth,
        height = view?.height ?? win.innerHeight
      const below = y + height - rect.bottom - 13,
        above = rect.top - y - 13
      const flip = below < Math.min(menu.scrollHeight + 2, 240) && above > below
      menu.style.maxHeight = Math.max(48, Math.min(312, flip ? above : below)) + 'px'
      menu.style.top = (flip ? rect.top - menu.offsetHeight - 5 : rect.bottom + 5) + 'px'
      const start = dir === 'rtl' ? rect.right - menu.offsetWidth : rect.left
      menu.style.left = Math.max(x + 8, Math.min(start, x + width - menu.offsetWidth - 8)) + 'px'
      menu.style.visibility = 'visible'
    }
    place()
    ;(target as HTMLElement | undefined)?.focus({ preventScroll: true })
    ;(target as HTMLElement | undefined)?.scrollIntoView?.({ block: 'nearest' })
    const dismiss = (event: Event) => {
      if (!node.contains(event.target as Node)) onDismiss.current(false)
    }
    // Detached from its cell, the menu would float over unrelated rows once
    // the trigger scrolls out of a table or panel.
    const sight =
      typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver((entries) => {
            if (entries.at(-1)?.isIntersecting) return
            if (menu.contains(doc.activeElement)) button.current?.focus({ preventScroll: true })
            onDismiss.current(false)
          })
    const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place)
    sight?.observe(node)
    sizes?.observe(node)
    sizes?.observe(menu)
    doc.addEventListener('pointerdown', dismiss, true)
    doc.addEventListener('focusin', dismiss, true)
    win.addEventListener('resize', place)
    win.visualViewport?.addEventListener('resize', place)
    doc.addEventListener('scroll', place, true)
    return () => {
      sight?.disconnect()
      sizes?.disconnect()
      doc.removeEventListener('pointerdown', dismiss, true)
      doc.removeEventListener('focusin', dismiss, true)
      win.removeEventListener('resize', place)
      win.visualViewport?.removeEventListener('resize', place)
      doc.removeEventListener('scroll', place, true)
      // Some engines reject showPopover() on an open popover when this reruns.
      if (menu.isConnected && typeof menu.hidePopover === 'function' && menu.matches(':popover-open'))
        menu.hidePopover()
    }
  }, [shown, hostReady, dir])
  function close() {
    setExpanded(false)
    button.current?.focus()
  }
  return (
    <div
      className={cx('au-dropdown', className)}
      style={style}
      ref={root}
      onKeyDown={(e) => {
        if (shown && e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          close()
        }
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={shown}
        aria-haspopup="menu"
        aria-controls={shown ? id : undefined}
        aria-label={label}
        disabled={blocked}
        onClick={() => setExpanded(!shown)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault()
            startAtEnd.current = e.key === 'ArrowUp'
            setExpanded(true)
          }
        }}
      >
        {trigger ??
          (index >= 0 && items[index].value === value
            ? items[index].label
            : t('更多选项', 'More options'))}
        <Icon name="down" size={14} />
      </button>
      {shown && (
        <div ref={panel} id={id} role="menu" aria-label={label ?? t('选项', 'Options')}>
          {items.map((item, i) => (
            <button
              type="button"
              key={item.value}
              tabIndex={-1}
              role="menuitemradio"
              disabled={item.disabled}
              aria-checked={item.value === value && !item.disabled}
              onClick={() => {
                setValue(item.value)
                close()
              }}
              onKeyDown={(e) => {
                const n = nextIndex(items, i, e.key, true, false)
                if (n >= 0) {
                  e.preventDefault()
                  panel.current?.querySelectorAll('button')[n]?.focus()
                } else if (e.key === 'Tab') close()
              }}
            >
              {item.label}
              {item.value === value && <Icon name="check" size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export interface AnchorProps extends NavigationStyle, Control<string> {
  /** IDs without the leading hash. */
  items: readonly { label: string; id: string }[]
  offset?: number
}

export function Anchor({
  items,
  offset = 12,
  className,
  style,
  'aria-label': label,
  value,
  defaultValue,
  onChange,
}: AnchorProps) {
  const { t } = useTheme()
  const [active, set] = useValue(value, defaultValue ?? items[0]?.id ?? '', onChange)
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const node = nav.current
    const win = node?.ownerDocument.defaultView
    if (!node || !win) return
    const sections = items
      .map((item) => node.ownerDocument.getElementById(item.id))
      .filter((el): el is HTMLElement => !!el)
    if (!sections.length) return
    let frame = 0
    const read = () => {
      frame = 0
      const current = sections.filter((el) => el.getBoundingClientRect().top <= offset + 2).at(-1)
      if (current && current.id !== active) set(current.id)
    }
    const refresh = () => {
      if (!frame) frame = win.requestAnimationFrame(read)
    }
    win.addEventListener('scroll', refresh, { passive: true })
    return () => {
      win.removeEventListener('scroll', refresh)
      win.cancelAnimationFrame(frame)
    }
  }, [items, active, set, offset])
  return (
    <nav
      ref={nav}
      className={cx('au-anchor', className)}
      style={style}
      aria-label={label ?? t('本页目录', 'On this page')}
    >
      {items.map((item) => (
        <a
          key={item.id}
          href={'#' + encodeURIComponent(item.id)}
          aria-current={active === item.id ? 'location' : undefined}
          onClick={(e) => {
            if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return
            const dest = e.currentTarget.ownerDocument.getElementById(item.id)
            e.preventDefault()
            if (!dest) return
            const win = dest.ownerDocument.defaultView
            if (win)
              win.scrollTo({
                top: win.scrollY + dest.getBoundingClientRect().top - offset,
                behavior: 'instant',
              })
            if (active !== item.id) set(item.id)
          }}
        >
          {item.label}
        </a>
      ))}
    </nav>
  )
}

export interface BackTopProps extends NavigationStyle {
  /** Set to zero to display a static control, including in a preview. */
  threshold?: number
  target?: RefObject<HTMLElement | null>
  children?: ReactNode
}

export function BackTop({
  threshold = 320,
  target,
  children,
  className,
  style,
  'aria-label': label,
}: BackTopProps) {
  const { t } = useTheme()
  const [visible, set] = useState(threshold <= 0)
  useEffect(() => {
    const node = target?.current ?? window
    const check = () => set(('scrollY' in node ? node.scrollY : node.scrollTop) >= threshold)
    check()
    node.addEventListener('scroll', check, { passive: true })
    return () => node.removeEventListener('scroll', check)
  }, [threshold, target])
  if (!visible) return null
  return (
    <button
      type="button"
      className={cx('au-backtop', className)}
      style={style}
      aria-label={label ?? t('回到顶部', 'Back to top')}
      onClick={() =>
        (target?.current ?? window).scrollTo({
          top: 0,
          behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
            ? 'instant'
            : 'smooth',
        })
      }
    >
      {children ?? <Icon name="up" />}
    </button>
  )
}

export interface CommandPaletteProps extends DropdownProps {
  items: readonly (Option & { keywords?: string[] })[]
  placeholder?: string
  /** Opt in to a document-level Ctrl/Cmd + K shortcut. Enable it in only one palette. */
  shortcut?: boolean
}

export function CommandPalette({
  items,
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  placeholder,
  shortcut,
  disabled,
  className,
  style,
  'aria-label': label,
  ...control
}: CommandPaletteProps) {
  const { t } = useTheme()
  const [expanded, setExpanded] = useValue(open, defaultOpen ?? false, onOpenChange)
  const [, setValue] = useValue(control.value, control.defaultValue ?? '', control.onChange)
  const [query, search] = useState('')
  const [cursor, move] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const id = useId()
  const name = label ?? t('命令面板', 'Command palette')
  const matches = items.filter((item) =>
    [item.label, ...(item.keywords ?? [])].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  const index = selectedIndex(matches, cursor)
  const shown = expanded && !disabled
  useEffect(() => {
    const pane = dialog.current
    if (!shown || !pane) return
    const origin = pane.ownerDocument.activeElement
    if (pane.showModal) pane.showModal()
    else pane.setAttribute('open', '')
    const leave = enterModal(pane)
    field.current?.focus()
    return () => {
      leave()
      if (pane.close) pane.close()
      else pane.removeAttribute('open')
      if (origin instanceof HTMLElement && origin.isConnected) origin.focus()
    }
  }, [shown])
  useEffect(() => {
    if (!shown) {
      search('')
      move('')
    } else
      dialog.current?.querySelector<HTMLElement>('[data-cursor]')?.scrollIntoView?.({ block: 'nearest' })
  }, [shown, index])
  useEffect(() => {
    if (!shortcut || disabled) return
    const listen = (e: globalThis.KeyboardEvent) => {
      if (
        !e.defaultPrevented &&
        (e.metaKey || e.ctrlKey) &&
        !e.shiftKey &&
        !e.altKey &&
        e.key.toLowerCase() === 'k'
      ) {
        e.preventDefault()
        setExpanded(!expanded)
      }
    }
    document.addEventListener('keydown', listen)
    return () => document.removeEventListener('keydown', listen)
  }, [shortcut, disabled, expanded, setExpanded])
  const choose = (item: Option | undefined) => {
    if (!item || item.disabled) return
    setValue(item.value)
    setExpanded(false)
  }
  return (
    <div className={cx('au-command', className)} style={style}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={shown}
        disabled={disabled}
        onClick={() => setExpanded(true)}
      >
        <Icon name="search" size={16} />
        {trigger ?? name}
      </button>
      {shown && (
        <dialog
          aria-label={name}
          ref={dialog}
          onCancel={(e) => {
            e.preventDefault()
            setExpanded(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              e.stopPropagation()
              setExpanded(false)
            }
          }}
        >
          <header>
            <Icon name="search" />
            <input
              role="combobox"
              ref={field}
              aria-expanded="true"
              aria-autocomplete="list"
              aria-label={name}
              aria-controls={id}
              aria-activedescendant={index >= 0 ? id + '-' + index : undefined}
              placeholder={placeholder ?? t('输入关键词…', 'Search commands…')}
              value={query}
              onChange={(e) => {
                search(e.target.value)
                move('')
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return
                if (e.key === 'Enter') {
                  e.preventDefault()
                  choose(matches[index])
                  return
                }
                const n = nextIndex(matches, index, e.key, true, false)
                if (n !== -1) {
                  e.preventDefault()
                  move(matches[n].value)
                }
              }}
            />
            <button type="button" aria-label={t('关闭', 'Close')} onClick={() => setExpanded(false)}>
              <Icon name="close" />
            </button>
          </header>
          <div id={id} role="listbox" aria-label={name}>
            {matches.map((item, i) => (
              <button
                type="button"
                id={id + '-' + i}
                role="option"
                tabIndex={-1}
                key={item.value}
                aria-selected={i === index}
                disabled={item.disabled}
                data-cursor={i === index || undefined}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(item)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {!matches.length && <p role="status">{t('未找到命令', 'No matching commands')}</p>}
        </dialog>
      )}
    </div>
  )
}
