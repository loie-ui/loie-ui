'use client'

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type Key,
} from 'react'
import { useTheme } from './provider'
import { CopyButton, Empty, IconButton } from './base'
import { useCompanionSignal } from './companion-signals'
import { Icon } from './icon'
import { useValue } from './utils'
import { enterModal } from './notice-layer'
import { safeUrl } from './special/shared'

interface Presentation {
  id?: string
  className?: string
  style?: CSSProperties
}
function box(kind: string, { className, style, id }: Presentation) {
  return { className: ['au-d', 'au-d-' + kind, className].filter(Boolean).join(' '), style, id }
}

export interface AvatarProps extends Presentation {
  src?: string
  name?: string
  size?: number
  shape?: 'circle' | 'square'
  children?: ReactNode
}
export function Avatar({ src, name, size = 40, shape = 'circle', children, ...rest }: AvatarProps) {
  const { locale, t } = useTheme()
  const [failed, setFailed] = useState<string>()
  const url = safeUrl(src)
  const letters = (
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => Array.from(word)[0])
      .join('') ?? ''
  ).toLocaleUpperCase(locale)
  return (
    <span
      {...box('avatar', rest)}
      data-shape={shape}
      role="img"
      aria-label={name || t('头像', 'Avatar')}
      style={{ width: size, height: size, fontSize: size * 0.38, ...rest.style }}
    >
      {url && url !== failed ? (
        <img src={url} alt="" onError={() => setFailed(url)} />
      ) : (
        (children ?? (letters || <Icon name="spark" size={size * 0.5} />))
      )}
    </span>
  )
}

export interface BadgeProps extends Presentation {
  count?: number
  overflowCount?: number
  showZero?: boolean
  dot?: boolean
  label?: string
  children?: ReactNode
}
export function Badge({
  count = 0,
  overflowCount = 99,
  showZero = false,
  dot = false,
  label,
  children,
  ...rest
}: BadgeProps) {
  const { number, t } = useTheme()
  const visible = dot || count > 0 || showZero
  return (
    <span {...box('badge', rest)} data-floating={children != null}>
      {children}
      {visible && (
        <span
          className="au-d-count"
          data-dot={dot}
          role="status"
          aria-label={label ?? (dot ? t('有更新', 'New activity') : number(count))}
        >
          {!dot && (count > overflowCount ? number(overflowCount) + '+' : number(count))}
        </span>
      )}
    </span>
  )
}

export interface StatisticProps extends Presentation {
  title: ReactNode
  value: number | string
  formatOptions?: Intl.NumberFormatOptions
  prefix?: ReactNode
  suffix?: ReactNode
}
export function Statistic({ title, value, formatOptions, prefix, suffix, ...rest }: StatisticProps) {
  const { number } = useTheme()
  return (
    <dl {...box('stat', rest)}>
      <dt>{title}</dt>
      <dd>
        {prefix}
        <strong>{typeof value === 'number' ? number(value, formatOptions) : value}</strong>
        {suffix}
      </dd>
    </dl>
  )
}

export interface ProgressProps extends Presentation {
  percent?: number
  label?: string
  showInfo?: boolean
  status?: 'normal' | 'success' | 'error'
}
export function Progress({ percent, label, status = 'normal', showInfo = true, ...rest }: ProgressProps) {
  const { number, t } = useTheme()
  const signal = useCompanionSignal<HTMLDivElement>(status === 'normal' ? null : status)
  const value =
    percent != null && Number.isFinite(percent) ? Math.max(0, Math.min(percent, 100)) : undefined
  const state =
    status === 'error' ? t('出错', 'Error') : status === 'success' ? t('完成', 'Complete') : undefined
  const heading = label ?? t('进度', 'Progress')
  return (
    <div ref={signal} {...box('progress', rest)} data-status={status}>
      {(showInfo || label || state) && (
        <div>
          <span>{label}</span>
          <span>
            {state}{' '}
            {showInfo && value != null
              ? number(value / 100, { style: 'percent', maximumFractionDigits: 1 })
              : ''}
          </span>
        </div>
      )}
      <progress value={value} max={100} aria-label={[heading, state].filter(Boolean).join(' ')} />
    </div>
  )
}

export interface DescriptionItem {
  label: ReactNode
  value: ReactNode
  id?: string
}
export interface DescriptionsProps extends Presentation {
  items: readonly DescriptionItem[]
  columns?: number
}
export function Descriptions({ items, columns = 2, ...rest }: DescriptionsProps) {
  const count = Math.max(1, Math.floor(columns))
  return (
    <dl
      {...box('desc', rest)}
      style={{
        gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,max(11rem,' + 100 / count + '%)),1fr))',
        ...rest.style,
      }}
    >
      {items.map((item, i) => (
        <div key={item.id ?? i}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export interface ListProps<T> extends Presentation {
  items: readonly T[]
  renderItem: (item: T, index: number) => ReactNode
  itemKey?: (item: T, index: number) => Key
  empty?: ReactNode
  ordered?: boolean
}
export function List<T>({ items, renderItem, itemKey, ordered = false, empty, ...rest }: ListProps<T>) {
  const Tag = ordered ? 'ol' : 'ul'
  if (!items.length) return <div {...box('list', rest)}>{empty ?? <Empty />}</div>
  return (
    <Tag {...box('list', rest)}>
      {items.map((item, i) => (
        <li key={itemKey?.(item, i) ?? i}>{renderItem(item, i)}</li>
      ))}
    </Tag>
  )
}

export interface TreeNode {
  id: string
  label: string
  icon?: ReactNode
  children?: readonly TreeNode[]
  disabled?: boolean
}
export interface TreeProps extends Presentation {
  items: readonly TreeNode[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
  expanded?: string[]
  defaultExpanded?: string[]
  onExpand?: (ids: string[]) => void
  label?: string
}

export function Tree({
  items,
  value,
  defaultValue = '',
  expanded,
  defaultExpanded = [],
  onChange,
  onExpand,
  label,
  ...rest
}: TreeProps) {
  const { t, dir } = useTheme()
  const [selected, choose] = useValue(value, defaultValue, onChange)
  const [open, expand] = useValue(expanded, defaultExpanded, onExpand)
  const [focus, setFocus] = useState<string>()
  const tree = useRef<HTMLUListElement>(null)
  const rows: { item: TreeNode; parent?: string }[] = []
  function collect(nodes: readonly TreeNode[], parent?: string) {
    for (const item of nodes) {
      rows.push({ item, parent })
      if (open.includes(item.id) && item.children) collect(item.children, item.id)
    }
  }
  collect(items)
  const tabStop =
    [focus, selected].find((id) => rows.some((row) => row.item.id === id)) ?? rows[0]?.item.id
  function move(id?: string) {
    const index = rows.findIndex((row) => row.item.id === id)
    if (index >= 0) tree.current?.querySelectorAll<HTMLElement>('[role=treeitem]')[index]?.focus()
  }
  function toggle(id: string) {
    expand(open.includes(id) ? open.filter((key) => key !== id) : [...open, id])
  }
  function keydown(event: KeyboardEvent<HTMLLIElement>, item: TreeNode) {
    const index = rows.findIndex((row) => row.item.id === item.id)
    if (event.target !== event.currentTarget) return
    const isOpen = open.includes(item.id)
    const nextKey = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const prevKey = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    switch (event.key) {
      case 'ArrowDown':
        move(rows[index + 1]?.item.id)
        break
      case 'ArrowUp':
        move(rows[index - 1]?.item.id)
        break
      case 'Home':
        move(rows[0]?.item.id)
        break
      case 'End':
        move(rows[rows.length - 1]?.item.id)
        break
      case nextKey:
        if (item.children?.length) {
          if (isOpen) move(item.children[0].id)
          else toggle(item.id)
        }
        break
      case prevKey:
        if (isOpen && item.children?.length) toggle(item.id)
        else move(rows[index].parent)
        break
      case 'Enter':
      case ' ':
        if (!item.disabled) choose(item.id)
        break
      default:
        return
    }
    event.stopPropagation()
    event.preventDefault()
  }
  function branch(nodes: readonly TreeNode[]): ReactNode {
    return nodes.map((item) => {
      const hasChildren = !!item.children?.length
      const isOpen = open.includes(item.id)
      return (
        <li
          key={item.id}
          role="treeitem"
          aria-label={item.label}
          aria-selected={item.id === selected}
          tabIndex={item.id === tabStop ? 0 : -1}
          aria-expanded={hasChildren ? isOpen : undefined}
          aria-disabled={item.disabled}
          onFocus={(event) => {
            if (event.target === event.currentTarget) setFocus(item.id)
          }}
          onKeyDown={(event) => keydown(event, item)}
        >
          <div
            onClick={(event) => {
              event.currentTarget.parentElement?.focus()
              if (hasChildren && (event.target as Element).closest('[data-expander]')) toggle(item.id)
              else if (!item.disabled) choose(item.id)
            }}
          >
            <span data-expander="">
              {hasChildren && (
                <Icon name={isOpen ? 'down' : dir === 'rtl' ? 'left' : 'right'} size={15} />
              )}
            </span>
            {item.icon ?? <Icon name={hasChildren ? 'folder' : 'file'} size={16} />}
            {item.label}
          </div>
          {hasChildren && isOpen && <ul role="group">{branch(item.children!)}</ul>}
        </li>
      )
    })
  }
  return (
    <ul {...box('tree', rest)} role="tree" ref={tree} aria-label={label ?? t('目录', 'Directory')}>
      {branch(items)}
    </ul>
  )
}

export interface CollapseItem {
  id: string
  label: ReactNode
  children: ReactNode
  disabled?: boolean
}
export interface CollapseProps extends Presentation {
  items: readonly CollapseItem[]
  activeKeys?: string[]
  defaultActiveKeys?: string[]
  onChange?: (ids: string[]) => void
  accordion?: boolean
}
export function Collapse({
  items,
  activeKeys,
  defaultActiveKeys = [],
  onChange,
  accordion,
  ...rest
}: CollapseProps) {
  const [keys, change] = useValue(activeKeys, defaultActiveKeys, onChange)
  const uid = useId()
  const active = accordion ? keys.slice(0, 1) : keys
  return (
    <div {...box('collapse', rest)}>
      {items.map((item, i) => {
        const open = active.includes(item.id)
        const panelId = uid + '-' + i
        return (
          <div key={item.id}>
            <button
              disabled={item.disabled}
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() =>
                change(
                  open
                    ? active.filter((k) => k !== item.id)
                    : accordion
                      ? [item.id]
                      : [...active, item.id],
                )
              }
            >
              {item.label}
              <Icon name={open ? 'up' : 'down'} size={16} />
            </button>
            <div hidden={!open} id={panelId}>
              {item.children}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export interface CarouselProps extends Presentation {
  items: readonly ReactNode[]
  index?: number
  defaultIndex?: number
  onChange?: (index: number) => void
  label?: string
}
export function Carousel({ items, index, defaultIndex = 0, onChange, label, ...rest }: CarouselProps) {
  const { number, t, dir } = useTheme()
  const [current, change] = useValue(index, defaultIndex, onChange)
  const total = items.length
  const active = Math.min(Math.max(0, Math.floor(current)), total - 1)
  if (!total) return <Empty {...rest} />
  return (
    <section {...box('carousel', rest)} aria-label={label ?? t('轮播', 'Carousel')}>
      <div className="au-d-slide" key={active}>
        {items[active]}
      </div>
      <div className="au-d-nav">
        <IconButton
          type="button"
          name={dir === 'rtl' ? 'right' : 'left'}
          disabled={total < 2}
          label={t('上一张', 'Previous slide')}
          onClick={() => change((active + total - 1) % total)}
        />
        <span role="status">
          {number(active + 1)} / {number(total)}
        </span>
        <IconButton
          type="button"
          name={dir === 'rtl' ? 'left' : 'right'}
          disabled={total < 2}
          label={t('下一张', 'Next slide')}
          onClick={() => change((active + 1) % total)}
        />
      </div>
    </section>
  )
}

export interface CalendarProps extends Presentation {
  /** Calendar day in YYYY-MM-DD form, independent of time zones. */
  value?: string
  defaultValue?: string
  onChange?: (day: string) => void
  firstDayOfWeek?: 0 | 1
  disabledDate?: (day: string) => boolean
  label?: string
}

const dayMs = 86400000
function calendarISO(date: Date) {
  return date.toISOString().slice(0, 10)
}
function validDay(input?: string) {
  if (!input || !/^\d{4}-\d{2}-\d{2}$/.test(input)) return false
  const parsed = new Date(input)
  return Number.isFinite(parsed.getTime()) && calendarISO(parsed) === input
}

export function Calendar({
  value,
  defaultValue = '',
  onChange,
  firstDayOfWeek,
  disabledDate,
  label,
  ...rest
}: CalendarProps) {
  const { t, locale, number, dir } = useTheme()
  const [selected, select] = useValue(value, defaultValue, onChange)
  const [cursor, setCursor] = useState(() => (validDay(selected) ? selected : calendarISO(new Date())))
  const calendar = useRef<HTMLDivElement>(null)
  const restore = useRef(false)
  useEffect(() => {
    if (validDay(selected)) setCursor(selected)
  }, [selected])
  useEffect(() => {
    if (restore.current) {
      restore.current = false
      calendar.current?.querySelector<HTMLButtonElement>('button[data-day="' + cursor + '"]')?.focus()
    }
  }, [cursor])
  const date = new Date(cursor)
  const start = new Date(date)
  start.setUTCDate(1)
  const weekStart = firstDayOfWeek ?? (/^en-US\b/i.test(locale) ? 0 : 1)
  const offset = (start.getUTCDay() - weekStart + 7) % 7
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC', calendar: 'gregory' })
  const monthName = format({ year: 'numeric', month: 'long' })
  const dayName = format({ dateStyle: 'full' })
  const weekday = format({ weekday: 'short' })
  const shiftMonth = (delta: number) => {
    const target = new Date(start)
    target.setUTCMonth(start.getUTCMonth() + delta)
    const end = new Date(target)
    end.setUTCMonth(target.getUTCMonth() + 1, 0)
    target.setUTCDate(Math.min(date.getUTCDate(), end.getUTCDate()))
    return target
  }
  const go = (target: Date, focus = false) => {
    if (target.getUTCFullYear() < 1 || target.getUTCFullYear() > 9999) return
    const next = calendarISO(target)
    if (next !== cursor) {
      restore.current = focus
      setCursor(next)
    }
  }
  function handleKey(event: KeyboardEvent<HTMLButtonElement>, day: Date) {
    const col = (day.getUTCDay() + 7 - weekStart) % 7
    const delta: Record<string, number> = {
      ArrowLeft: dir === 'rtl' ? 1 : -1,
      ArrowRight: dir === 'rtl' ? -1 : 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -col,
      End: 6 - col,
    }
    if (Object.hasOwn(delta, event.key)) go(new Date(day.getTime() + delta[event.key] * dayMs), true)
    else if (event.key === 'PageUp' || event.key === 'PageDown')
      go(shiftMonth(event.key === 'PageUp' ? -1 : 1), true)
    else return
    event.preventDefault()
  }
  return (
    <div
      {...box('calendar', rest)}
      ref={calendar}
      role="group"
      aria-label={label ?? t('日历', 'Calendar')}
    >
      <div className="au-d-nav">
        <IconButton
          type="button"
          name={dir === 'rtl' ? 'right' : 'left'}
          label={t('上个月', 'Previous month')}
          disabled={shiftMonth(-1).getUTCFullYear() < 1}
          onClick={() => go(shiftMonth(-1))}
        />
        <strong aria-live="polite">{monthName.format(start)}</strong>
        <IconButton
          type="button"
          name={dir === 'rtl' ? 'left' : 'right'}
          label={t('下个月', 'Next month')}
          disabled={shiftMonth(1).getUTCFullYear() > 9999}
          onClick={() => go(shiftMonth(1))}
        />
      </div>
      <div className="au-d-days">
        {Array.from({ length: 7 }, (_, i) => (
          <small key={i}>{weekday.format(start.getTime() + (i - offset) * dayMs)}</small>
        ))}
        {Array.from({ length: 42 }, (_, i) => {
          const day = new Date(start.getTime() + (i - offset) * dayMs)
          if (day.getUTCFullYear() < 1 || day.getUTCFullYear() > 9999) return <span key={i} />
          const iso = calendarISO(day),
            disabled = disabledDate?.(iso)
          return (
            <button
              type="button"
              key={iso}
              data-day={iso}
              aria-label={dayName.format(day)}
              aria-disabled={disabled}
              data-outside={day.getUTCMonth() !== start.getUTCMonth()}
              aria-pressed={iso === selected}
              tabIndex={iso === cursor ? 0 : -1}
              onKeyDown={(e) => handleKey(e, day)}
              onClick={() => {
                if (!disabled) {
                  go(day, true)
                  select(iso)
                }
              }}
            >
              {number(day.getUTCDate())}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export interface TimelineItem {
  id?: string
  label?: ReactNode
  children: ReactNode
  icon?: ReactNode
}
export interface TimelineProps extends Presentation {
  items: readonly TimelineItem[]
  reverse?: boolean
}
export function Timeline({ items, reverse, ...rest }: TimelineProps) {
  const list = items.map((item, i) => (
    <li key={item.id ?? i}>
      <span>{item.icon ?? <Icon name="spark" size={16} />}</span>
      <div>
        {item.label != null && <small>{item.label}</small>}
        {item.children}
      </div>
    </li>
  ))
  return <ol {...box('timeline', rest)}>{reverse ? list.reverse() : list}</ol>
}

export interface ImageProps extends Presentation {
  src: string
  alt: string
  preview?: boolean
  fallback?: ReactNode
  loading?: 'lazy' | 'eager'
}

export function Image({ src, alt, preview = true, fallback, loading = 'lazy', ...rest }: ImageProps) {
  const { t } = useTheme()
  const dialog = useRef<HTMLDialogElement>(null)
  const leave = useRef<(() => void) | undefined>(undefined)
  const [failed, setFailed] = useState<string>()
  const url = safeUrl(src)
  const zoomable = preview && !!url && src !== failed
  // The preview can go away while this component stays, for example when a new
  // source fails to load.
  useEffect(() => () => leave.current?.(), [zoomable])
  const label = alt || t('图片预览', 'Image preview')
  if (!url || src === failed)
    return <div {...box('image', rest)}>{fallback ?? t('图片不可用', 'Image unavailable')}</div>
  const thumbnail = <img src={url} alt={alt} loading={loading} onError={() => setFailed(src)} />
  return (
    <div {...box('image', rest)}>
      {!preview ? (
        thumbnail
      ) : (
        <>
          <button
            type="button"
            aria-label={t('放大', 'Enlarge') + ' ' + label}
            onClick={() => {
              const pane = dialog.current
              if (!pane || pane.open) return
              pane.showModal()
              leave.current = enterModal(pane)
            }}
          >
            {thumbnail}
          </button>
          <dialog
            ref={dialog}
            aria-label={label}
            onClose={() => leave.current?.()}
            onClick={(e) => {
              if (e.target === e.currentTarget) dialog.current?.close()
            }}
          >
            <IconButton
              label={t('关闭', 'Close')}
              type="button"
              name="close"
              onClick={() => dialog.current?.close()}
            />
            <img src={url} alt={alt} loading="lazy" />
          </dialog>
        </>
      )}
    </div>
  )
}

export interface CodeBlockProps extends Presentation {
  code: string
  language?: string
  copyable?: boolean
}
export function CodeBlock({ code, language, copyable = true, ...rest }: CodeBlockProps) {
  const { t } = useTheme()
  return (
    <figure {...box('code', rest)}>
      <figcaption>
        <span>{language ?? t('代码', 'Code')}</span>
        {copyable && <CopyButton text={code} />}
      </figcaption>
      <pre tabIndex={0}>
        <code>{code}</code>
      </pre>
    </figure>
  )
}

export interface CountdownProps extends Presentation {
  /** Absolute target as a Date or Unix milliseconds. */
  target: Date | number
  onFinish?: () => void
  label?: string
}
export function Countdown({ target, onFinish, label, ...rest }: CountdownProps) {
  const { t, number } = useTheme()
  const deadline = Number(target)
  const [remaining, setRemaining] = useState<number>()
  const callback = useRef(onFinish)
  const fired = useRef<number | undefined>(undefined)
  useEffect(() => {
    callback.current = onFinish
  }, [onFinish])
  useEffect(() => {
    let handle: ReturnType<typeof setTimeout> | undefined
    if (fired.current !== deadline) fired.current = undefined
    function tick() {
      const ms = Math.max(0, deadline - Date.now())
      setRemaining(Math.ceil(ms / 1000))
      if (ms > 0) handle = setTimeout(tick, ms % 1000 || 1000)
      else if (fired.current !== deadline) {
        fired.current = deadline
        callback.current?.()
      }
    }
    if (Number.isFinite(deadline)) tick()
    else setRemaining(undefined)
    return () => clearTimeout(handle)
  }, [deadline])
  const days = remaining === undefined ? 0 : Math.floor(remaining / 86400)
  const time =
    remaining === undefined
      ? '–:–:–'
      : [Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60]
          .map((value) => number(value, { minimumIntegerDigits: 2, useGrouping: false }))
          .join(':')
  return (
    <span {...box('countdown', rest)} role="timer" aria-label={label ?? t('倒计时', 'Countdown')}>
      {days > 0 && number(days, { style: 'unit', unit: 'day', unitDisplay: 'short' }) + ' '}
      {time}
    </span>
  )
}

export interface HeatmapProps extends Presentation {
  title: string
  columns: readonly string[]
  rows: readonly { label: string; values: readonly (number | null)[] }[]
  onSelect?: (row: number, column: number, value: number) => void
}
export function Heatmap({ title, columns, rows, onSelect, ...rest }: HeatmapProps) {
  const { number, t } = useTheme()
  let min = Infinity,
    max = -Infinity
  for (const row of rows)
    for (const v of row.values)
      if (v != null && Number.isFinite(v)) {
        min = Math.min(min, v)
        max = Math.max(max, v)
      }
  return (
    <div {...box('heatmap', rest)}>
      <table>
        <caption>{title}</caption>
        <thead>
          <tr>
            <td />
            {columns.map((heading, i) => (
              <th scope="col" key={i}>
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              <th scope="row">{row.label}</th>
              {columns.map((name, c) => {
                const v = row.values[c]
                if (v == null || !Number.isFinite(v))
                  return (
                    <td key={c}>
                      <span aria-label={t('无数据', 'No data')}>—</span>
                    </td>
                  )
                const strength = max === min ? 1 : (v - min) / (max - min)
                const text = number(v)
                return (
                  <td
                    key={c}
                    style={{
                      backgroundColor:
                        'color-mix(in srgb,var(--au-heat) ' +
                        (8 + strength * 34) +
                        '%,var(--au-surface))',
                    }}
                  >
                    {onSelect ? (
                      <button
                        type="button"
                        onClick={() => onSelect(r, c, v)}
                        aria-label={row.label + ' · ' + name + ' · ' + text}
                      >
                        {text}
                      </button>
                    ) : (
                      text
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
