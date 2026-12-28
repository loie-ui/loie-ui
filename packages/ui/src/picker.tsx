import { ParentDialogReady } from './layer-context'
import { useFormReset } from './form-reset'
import { useContext } from 'react'
import {
  forwardRef,
  useRef,
  useState,
  useId,
  useEffect,
  useMemo,
  useImperativeHandle,
  useCallback,
  type SelectHTMLAttributes,
  type ReactNode,
  type KeyboardEvent,
  type ForwardedRef,
} from 'react'
import { cx, type Control, type Option } from './utils'
import { useTheme, type ComponentSize } from './provider'
import { Icon } from './icon'
export interface TreeOption extends Option {
  children?: readonly TreeOption[]
  group?: string
  keywords?: string[]
  description?: string
}
type PickBase = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'value' | 'defaultValue' | 'children' | 'multiple' | 'onChange' | 'size' | 'onSelect'
> & {
  options: readonly TreeOption[]
  placeholder?: string
  /** Automatically window plain lists over 200 items. Disable to expose every native option. */
  virtual?: boolean
  showSearch?: boolean
  allowClear?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  onSearch?: (value: string) => void
  loading?: boolean
  size?: ComponentSize
  emptyText?: ReactNode
  optionRender?: (item: TreeOption) => ReactNode
}
type SingleSelectProps = PickBase & Control<string> & { mode?: 'single' }
export type MultiSelectProps = PickBase & Control<string[]> & { maxCount?: number; maxTagCount?: number }
export type SelectProps = SingleSelectProps | (MultiSelectProps & { mode: 'multiple' })
export type TreeSelectProps = SelectProps
export type CascaderProps = PickBase & Control<string[]> & { changeOnSelect?: boolean }
type NodeItem = {
  item: TreeOption
  key: string
  path: string[]
  labels: string[]
  depth: number
  parent?: string
  disabled: boolean
  branch: boolean
}
type Variant = 'single' | 'multi' | 'tree' | 'treemulti' | 'cascade'
function indexOptions(options: readonly TreeOption[], variant: Variant) {
  const nodes: NodeItem[] = []
  const seen = new Set<string>()
  const ancestors = new Set<TreeOption>()
  function walk(items: readonly TreeOption[], parent?: NodeItem) {
    for (const item of items) {
      if (ancestors.has(item)) continue
      const path = [...(parent?.path ?? []), item.value]
      // Value identity is global for Select/TreeSelect, scoped to a path for Cascader.
      // Never let malformed data turn the parent index into a cycle.
      const key = variant === 'cascade' ? JSON.stringify(path) : item.value
      if (seen.has(key)) continue
      seen.add(key)
      const node: NodeItem = {
        key,
        path,
        labels: [...(parent?.labels ?? []), item.label],
        item,
        disabled: !!(item.disabled || parent?.disabled),
        branch: !!item.children?.length,
        depth: path.length - 1,
        parent: parent?.key,
      }
      nodes.push(node)
      if (item.children) {
        ancestors.add(item)
        const before = nodes.length
        walk(item.children, node)
        node.branch = nodes.length > before
        ancestors.delete(item)
      }
    }
  }
  walk(options)
  return nodes
}

type PickerProps = PickBase & {
  variant: Variant
  keys?: string[]
  initial?: string[]
  onChoose: (keys: string[]) => void
  maxCount?: number
  maxTagCount?: number
  changeOnSelect?: boolean
  fieldRef?: ForwardedRef<HTMLSelectElement>
}
function Picker({
  variant,
  options,
  placeholder,
  virtual,
  showSearch,
  allowClear,
  open,
  defaultOpen = false,
  onOpenChange,
  onSearch,
  loading,
  size,
  emptyText,
  optionRender,
  keys,
  initial,
  onChoose,
  maxCount,
  maxTagCount = 3,
  changeOnSelect,
  fieldRef,
  className,
  style,
  onKeyDown,
  onClick,
  onMouseDown,
  disabled,
  dir,
  ...attrs
}: PickerProps) {
  const { t, locale, size: globalSize, dir: rootDir } = useTheme()
  const id = useId(),
    multiple = variant === 'multi' || variant === 'treemulti',
    tree = variant === 'tree' || variant === 'treemulti',
    cascade = variant === 'cascade'
  const nodes = useMemo(() => indexOptions(options, variant), [options, variant])
  const windowed = useMemo(
    () =>
      (virtual ?? nodes.length > 200) &&
      !tree &&
      !cascade &&
      !optionRender &&
      nodes.every((n) => !n.item.group && !n.item.description),
    [virtual, tree, cascade, nodes, optionRender],
  )
  const rowHeight = { small: 40, medium: 46, large: 54 }[size ?? globalSize]
  const viewport = useRef<HTMLDivElement>(null)
  const [offset, setOffset] = useState(0)
  const defaults =
    initial ??
    (multiple || placeholder != null || cascade ? [] : [nodes.find((n) => !n.disabled)?.key ?? ''])
  const [local, setLocal] = useState(defaults),
    [expanded, setExpanded] = useState<string[]>([]),
    [trail, setTrail] = useState<NodeItem[]>([])
  const canOpen = useContext(ParentDialogReady)
  const [inheritedDisabled, setInheritedDisabled] = useState(false)
  const [shown, setShown] = useState(defaultOpen),
    requested = (open ?? shown) && !disabled && canOpen,
    isOpen = requested && !inheritedDisabled
  const [query, setQuery] = useState(''),
    [highlight, highlightKey] = useState<string | null | undefined>(null)
  const root = useRef<HTMLDivElement>(null),
    select = useRef<HTMLSelectElement>(null),
    layer = useRef<HTMLDivElement>(null),
    search = useRef<HTMLInputElement>(null)
  useImperativeHandle(fieldRef, () => select.current!, [])
  const wanted = keys ?? local
  const byKey = useMemo(() => new Map(nodes.map((n) => [n.key, n])), [nodes])
  // Disabled native options are omitted from FormData even when selected.
  // A former leaf can become an unselectable branch after an options refresh.
  const selectable = (n: NodeItem) => !n.disabled && !(cascade && n.branch && !changeOnSelect)
  const chosen = wanted.map((k) => byKey.get(k)).filter((n): n is NodeItem => !!n && selectable(n))
  const current = chosen.map((n) => n.key)
  const unavailable = !multiple && !chosen.length
  const title = (n: NodeItem) => n.labels.join(' / ')
  const prompt = placeholder ?? t('请选择', 'Select an option')
  const rtl = (dir ?? rootDir) === 'rtl'
  const queryKey = query.trim().toLocaleLowerCase(locale)
  const activeTrail = trail.map((n) => byKey.get(n.key)).filter((n): n is NodeItem => !!n && !n.disabled)
  const expandedKeys = useMemo(() => new Set(expanded), [expanded])
  const columns: NodeItem[][] = !isOpen
    ? [[]]
    : !tree && !cascade && !queryKey
      ? [nodes]
      : cascade && !queryKey
        ? [undefined, ...activeTrail].map((n) => nodes.filter((x) => x.parent === n?.key))
        : [
            nodes.filter((n) => {
              if (queryKey)
                return (
                  (!cascade || !n.branch || changeOnSelect) &&
                  [title(n), n.item.value, ...(n.item.keywords ?? [])].some((v) =>
                    v.toLocaleLowerCase(locale).includes(queryKey),
                  )
                )
              if (!tree) return true
              return n.path.slice(0, -1).every((key) => expandedKeys.has(key))
            }),
          ]
  const limit =
    multiple && maxCount != null && Number.isFinite(maxCount)
      ? Math.max(0, Math.floor(maxCount))
      : Infinity
  const atLimit = (n: NodeItem) => multiple && current.length >= limit && !current.includes(n.key)
  // Branches stay navigable at the limit so a selected child can be removed.
  const blocked = (n: NodeItem) => n.disabled || (atLimit(n) && !(tree && n.branch && !queryKey))
  const visible = columns.length === 1 ? columns[0] : columns.flat(),
    active =
      highlight === undefined
        ? undefined
        : (visible.find((n) => n.key === highlight && !blocked(n)) ??
          visible.find((n) => current.includes(n.key) && !blocked(n)) ??
          visible.find((n) => !blocked(n)))
  const optionId = (n: NodeItem) =>
    id +
    '-' +
    JSON.stringify(n.path)
      .split('')
      .map((c) => c.charCodeAt(0).toString(16))
      .join('-')
  const start = windowed
    ? Math.max(0, Math.min(Math.floor(offset / rowHeight) - 4, visible.length - 14))
    : 0
  const end = windowed ? Math.min(visible.length, start + 18) : visible.length
  const activeIndex = windowed && active ? visible.indexOf(active) : -1
  const action = useRef(onOpenChange)
  useEffect(() => {
    action.current = onOpenChange
  }, [onOpenChange])
  const close = useCallback((restore = false) => {
    setShown(false)
    setOffset(0)
    setQuery('')
    highlightKey(null)
    setTrail([])
    action.current?.(false)
    if (restore) select.current?.focus({ preventScroll: true })
  }, [])
  // A popover is not a native form control. Respect disabled fieldsets around
  // the trigger, including the first-legend exception, while it is open.
  useEffect(() => {
    if (!requested) return
    const field = select.current!
    let previous = false
    const sync = () => {
      const next = field.matches(':disabled')
      setInheritedDisabled(next)
      if (next && !previous) close()
      previous = next
    }
    sync()
    const Observer = field.ownerDocument.defaultView?.MutationObserver
    if (!Observer) return
    let observer: MutationObserver | undefined
    for (let parent = field.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName !== 'FIELDSET') continue
      observer ??= new Observer(sync)
      observer.observe(parent, { attributeFilter: ['disabled'] })
    }
    return () => observer?.disconnect()
  }, [requested, close])
  const fieldDisabled = () => disabled || select.current?.matches(':disabled')
  function begin() {
    if (fieldDisabled() || isOpen) return
    setInheritedDisabled(false)
    const first = chosen[0]
    if (first && tree) setExpanded((prev) => [...new Set([...prev, ...first.path.slice(0, -1)])])
    if (first && cascade)
      setTrail(
        first.path.slice(0, -1).map((_, i) => byKey.get(JSON.stringify(first.path.slice(0, i + 1)))!),
      )
    setShown(true)
    onOpenChange?.(true)
    highlightKey(first?.key ?? null)
  }
  function change(next: string[]) {
    if (fieldDisabled()) return
    // A native select-all or an accessibility action can bypass the popup.
    // Reject an oversized edit atomically. A lowered limit still permits removal.
    if (
      next.length > limit &&
      (next.length >= current.length || next.some((key) => !current.includes(key)))
    )
      return
    if (keys === undefined) setLocal(next)
    onChoose(next)
  }
  function expand(n: NodeItem) {
    if (fieldDisabled()) return
    if (cascade) {
      setTrail([...activeTrail.slice(0, n.depth), n])
      highlightKey(nodes.find((x) => x.parent === n.key && !x.disabled)?.key ?? n.key)
    } else {
      setExpanded((old) => (old.includes(n.key) ? old.filter((k) => k !== n.key) : old.concat(n.key)))
      highlightKey(n.key)
    }
  }
  function choose(n: NodeItem) {
    if (fieldDisabled() || blocked(n)) return
    if (!selectable(n) || atLimit(n)) {
      expand(n)
      return
    }
    if (multiple) {
      change(current.includes(n.key) ? current.filter((k) => k !== n.key) : [...current, n.key])
      highlightKey(n.key)
      search.current?.focus({ preventScroll: true })
    } else {
      change([n.key])
      close(true)
    }
  }
  useFormReset(
    select,
    () => {
      if (keys === undefined) setLocal(defaults)
      if (isOpen) close()
    },
    attrs.form,
  )
  // Preserve native constraint validation, submission, external refs and reset semantics.
  useEffect(() => {
    for (const o of Array.from(select.current!.options))
      if (o.defaultSelected !== o.selected) o.defaultSelected = o.selected
  })
  useEffect(() => {
    if (!isOpen) return
    const trigger = root.current!,
      popup = layer.current!,
      doc = trigger.ownerDocument,
      win = doc.defaultView!
    if (typeof popup.showPopover === 'function') {
      popup.setAttribute('popover', 'manual')
      popup.showPopover()
    }
    function place() {
      const r = trigger.getBoundingClientRect()
      const viewport = win.visualViewport
      const W = viewport?.width ?? win.innerWidth,
        H = viewport?.height ?? win.innerHeight,
        x0 = viewport?.offsetLeft ?? 0,
        y0 = viewport?.offsetTop ?? 0
      const below = y0 + H - r.bottom - 16,
        above = r.top - y0 - 16,
        flip = below < 230 && above > below
      const w = Math.min(W - 20, Math.max(r.width, cascade ? 464 : 186))
      popup.style.width = w + 'px'
      popup.style.maxHeight = Math.max(80, Math.min(342, flip ? above : below)) + 'px'
      popup.style.left = Math.max(x0 + 10, Math.min(rtl ? r.right - w : r.left, x0 + W - w - 10)) + 'px'
      popup.style.top =
        Math.max(
          y0 + 8,
          Math.min(flip ? r.top - popup.offsetHeight - 7 : r.bottom + 7, y0 + H - popup.offsetHeight - 8),
        ) + 'px'
      popup.dataset.side = flip ? 'top' : 'bottom'
      popup.style.visibility = 'visible'
    }
    function outside(e: Event) {
      if (e.target instanceof Node && !trigger.contains(e.target)) close()
    }
    function escape(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape' && !e.isComposing) {
        e.preventDefault()
        e.stopPropagation()
        close(true)
      }
    }
    place()
    search.current?.focus({ preventScroll: true })
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place)
    ro?.observe(trigger)
    ro?.observe(popup)
    doc.addEventListener('pointerdown', outside, true)
    doc.addEventListener('focusin', outside, true)
    doc.addEventListener('keydown', escape, true)
    win.addEventListener('scroll', place, true)
    win.addEventListener('resize', place)
    win.visualViewport?.addEventListener('resize', place)
    return () => {
      ro?.disconnect()
      doc.removeEventListener('pointerdown', outside, true)
      doc.removeEventListener('focusin', outside, true)
      doc.removeEventListener('keydown', escape, true)
      win.removeEventListener('scroll', place, true)
      win.removeEventListener('resize', place)
      win.visualViewport?.removeEventListener('resize', place)
      if (popup.isConnected && popup.matches?.('[popover]') && popup.matches(':popover-open'))
        popup.hidePopover()
    }
  }, [isOpen, cascade, close, rtl])
  const targetId =
    active && !loading && (!windowed || (activeIndex >= start && activeIndex < end))
      ? optionId(active)
      : undefined
  useEffect(() => {
    if (!isOpen || loading || !active) return
    if (windowed && viewport.current && activeIndex >= 0) {
      const scroll = viewport.current,
        top = activeIndex * rowHeight
      if (top < scroll.scrollTop) scroll.scrollTop = top
      else if (top + rowHeight > scroll.scrollTop + scroll.clientHeight)
        scroll.scrollTop = top + rowHeight - scroll.clientHeight
      setOffset(scroll.scrollTop)
      return
    }
    if (!targetId) return
    const target = select.current?.ownerDocument.getElementById(targetId)
    target?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [isOpen, targetId, windowed, activeIndex, rowHeight, loading, active])
  function keyboard(e: KeyboardEvent<HTMLElement>) {
    if (fieldDisabled() || e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'Tab') {
      if (isOpen) close()
      return
    }
    if (e.key === 'Escape' && isOpen) {
      e.preventDefault()
      e.stopPropagation()
      close(true)
      return
    }
    const typing = e.target === search.current
    if (!typing && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      begin()
      if (showSearch) {
        setQuery(e.key)
        onSearch?.(e.key)
      } else
        highlightKey(
          nodes.find(
            (n) =>
              !blocked(n) &&
              n.item.label.toLocaleLowerCase(locale).startsWith(e.key.toLocaleLowerCase(locale)),
          )?.key ?? null,
        )
      return
    }
    if (!['Enter', ' ', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'ArrowRight', 'ArrowLeft'].includes(e.key))
      return
    if (
      typing &&
      (e.key === ' ' || (queryKey && ['Home', 'End', 'ArrowRight', 'ArrowLeft'].includes(e.key)))
    )
      return
    e.preventDefault()
    if (!isOpen) {
      begin()
      return
    }
    if (loading) return
    if (!active) {
      if (windowed && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        const forward = e.key === 'Home' || e.key === 'ArrowDown'
        const from =
          e.key === 'Home' ? 0 : e.key === 'End' ? visible.length - 1 : Math.floor(offset / rowHeight)
        for (let i = from; i >= 0 && i < visible.length; i += forward ? 1 : -1) {
          if (!blocked(visible[i])) {
            highlightKey(visible[i].key)
            break
          }
        }
      }
      return
    }
    if (e.key === 'Enter' || e.key === ' ') {
      choose(active)
      return
    }
    if (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      if (active.branch && (cascade || (tree && !expanded.includes(active.key)))) expand(active)
      else highlightKey(visible.find((n) => n.parent === active.key && !blocked(n))?.key ?? active.key)
      return
    }
    if (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (tree && expanded.includes(active.key)) expand(active)
      else if (active.parent) {
        highlightKey(active.parent)
        if (cascade) setTrail(activeTrail.slice(0, -1))
      }
      return
    }
    const list = (columns.find((c) => c.includes(active)) ?? []).filter((n) => !blocked(n))
    const at = list.indexOf(active)
    const index =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? list.length - 1
          : (at + (e.key === 'ArrowUp' ? -1 : 1) + list.length) % list.length
    highlightKey(list[index]?.key ?? null)
  }
  const shownTags = chosen.slice(0, Math.max(0, maxTagCount))
  return (
    <div
      className={cx('au-pick', className)}
      style={style}
      ref={root}
      data-size={size ?? globalSize}
      dir={dir}
      data-open={isOpen || undefined}
      data-multiple={multiple || undefined}
    >
      <select
        {...attrs}
        disabled={disabled}
        className={cx('au-input', 'au-select', multiple && 'au-multi-source')}
        ref={select}
        multiple={multiple}
        value={multiple ? current : (current[0] ?? '')}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={isOpen ? id : undefined}
        aria-activedescendant={isOpen && !showSearch ? targetId : undefined}
        onMouseDown={(e) => {
          onMouseDown?.(e)
          if (!e.defaultPrevented && e.button === 0) {
            e.preventDefault()
            e.currentTarget.focus({ preventScroll: true })
          }
        }}
        onClick={(e) => {
          onClick?.(e)
          if (e.defaultPrevented) return
          e.preventDefault()
          if (isOpen) close(true)
          else begin()
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e)
          if (!e.defaultPrevented) keyboard(e)
        }}
        onChange={(e) => {
          const selected = Array.from(e.currentTarget.selectedOptions)
          if (selected.some((option) => option.disabled)) return
          change(selected.filter((option) => !option.hidden).map((option) => option.value))
        }}
      >
        {!multiple && (unavailable || (!byKey.has('') && (placeholder != null || allowClear))) && (
          <option value="" hidden>
            {prompt}
          </option>
        )}
        {(windowed ? chosen : nodes).map((n) => (
          <option key={n.key} disabled={!selectable(n)} value={n.key}>
            {title(n)}
          </option>
        ))}
      </select>
      {multiple && (
        <div className="au-pick-tags" aria-hidden="true">
          {shownTags.map((n) => (
            <span key={n.key}>{n.item.label}</span>
          ))}
          {!chosen.length && <small>{prompt}</small>}
          {chosen.length > shownTags.length && <small>+{chosen.length - shownTags.length}</small>}
        </div>
      )}
      {allowClear && chosen.length > 0 && current[0] !== '' && !disabled && (
        <button
          className="au-pick-clear"
          type="button"
          aria-label={t('清除选择', 'Clear selection')}
          onClick={() => {
            change([])
            select.current?.focus()
            if (isOpen) close(true)
          }}
        >
          <Icon name="close" size={14} />
        </button>
      )}
      {isOpen && (
        <div
          className="au-pick-popup"
          ref={layer}
          onClickCapture={(e) => {
            // A surrounding label can forward an option click to its native
            // select, reopening the menu or toggling a different field.
            // Capture covers expanders that stop bubbling. Leave the search
            // label, inputs, buttons and links to their native behavior.
            const label = e.currentTarget.closest('label')
            if (
              label &&
              e.target instanceof Element &&
              e.target.closest('label, input, button, a[href], select, textarea, [contenteditable]') ===
                label
            )
              e.preventDefault()
          }}
          onMouseDown={(e) => {
            if (!(e.target instanceof HTMLInputElement)) e.preventDefault()
          }}
        >
          {showSearch && (
            <label className="au-pick-find">
              <Icon name="search" size={16} />
              <input
                ref={search}
                value={query}
                placeholder={t('搜索选项', 'Search options')}
                aria-label={t('搜索选项', 'Search options')}
                role="combobox"
                aria-expanded
                aria-controls={id}
                aria-activedescendant={targetId}
                onKeyDown={keyboard}
                onChange={(e) => {
                  setOffset(0)
                  if (viewport.current) viewport.current.scrollTop = 0
                  setQuery(e.target.value)
                  onSearch?.(e.target.value)
                  highlightKey(null)
                }}
              />
            </label>
          )}
          {cascade && activeTrail.length > 0 && !queryKey && (
            <button
              className="au-cascade-back"
              type="button"
              onClick={() => {
                highlightKey(activeTrail.at(-1)!.key)
                setTrail(activeTrail.slice(0, -1))
              }}
            >
              <Icon name={rtl ? 'right' : 'left'} size={15} />
              {activeTrail.at(-1)?.labels.join(' / ')}
            </button>
          )}
          <div
            id={id}
            data-cascade={(cascade && !queryKey) || undefined}
            className="au-pick-columns"
            role="listbox"
            aria-label={attrs['aria-label'] ?? prompt}
            aria-multiselectable={multiple || undefined}
          >
            {loading || !visible.length ? (
              <div className="au-pick-empty" role="status">
                {loading ? t('加载中', 'Loading') : (emptyText ?? t('没有匹配项', 'No matches'))}
              </div>
            ) : (
              columns.map((group, i) => (
                <div
                  className="au-pick-column"
                  key={i}
                  role="presentation"
                  ref={i === 0 ? viewport : undefined}
                  onScroll={
                    windowed
                      ? (e) => {
                          const { scrollTop, clientHeight } = e.currentTarget
                          setOffset(scrollTop)
                          // Scrolling with a wheel can unmount the focused row. Enter must not
                          // commit a now-invisible choice, even if the query has not changed.
                          const first = Math.ceil(scrollTop / rowHeight)
                          const last = Math.floor((scrollTop + clientHeight) / rowHeight) - 1
                          if (activeIndex < first || activeIndex > last) {
                            const next = visible
                              .slice(first, Math.max(first + 1, last + 1))
                              .find((n) => !blocked(n))
                            // No selectable row on screen: suspend active selection rather than
                            // jumping to the first option above the user's scroll position.
                            highlightKey(next?.key)
                          }
                        }
                      : undefined
                  }
                >
                  {windowed && <div style={{ height: start * rowHeight }} />}
                  {(windowed ? group.slice(start, end) : group).map((n, j) => {
                    const on = current.includes(n.key),
                      hasChild = n.branch && !queryKey
                    return (
                      <div
                        key={n.key}
                        role="presentation"
                        style={windowed ? { height: rowHeight, display: 'flow-root' } : undefined}
                      >
                        {n.item.group && group[j - 1]?.item.group !== n.item.group && (
                          <div className="au-pick-group">{n.item.group}</div>
                        )}
                        <div
                          role="option"
                          id={optionId(n)}
                          aria-posinset={windowed ? start + j + 1 : undefined}
                          aria-setsize={windowed ? group.length : undefined}
                          aria-selected={on}
                          aria-disabled={blocked(n)}
                          data-active={n.key === active?.key || undefined}
                          data-parent={(cascade && activeTrail[i]?.key === n.key) || undefined}
                          onClick={() => choose(n)}
                          style={{
                            paddingInlineStart: 12 + (tree && !queryKey ? n.depth * 17 : 0),
                            ...(windowed ? { height: rowHeight - 4, minHeight: 0 } : null),
                          }}
                        >
                          {tree && !queryKey && (
                            <span
                              className="au-pick-expander"
                              onClick={(e) => {
                                if (hasChild && !blocked(n)) {
                                  e.stopPropagation()
                                  expand(n)
                                }
                              }}
                            >
                              {hasChild && (
                                <Icon
                                  name={expanded.includes(n.key) ? 'down' : rtl ? 'left' : 'right'}
                                  size={15}
                                />
                              )}
                            </span>
                          )}
                          {multiple && (
                            <span className="au-pick-box">{on && <Icon name="check" size={13} />}</span>
                          )}
                          <span className="au-pick-label">
                            {optionRender?.(n.item) ?? (queryKey ? title(n) : n.item.label)}
                            {n.item.description && <small>{n.item.description}</small>}
                          </span>
                          {!multiple && on && <Icon name="check" size={16} />}
                          {cascade && hasChild && (
                            <span
                              className="au-pick-expander"
                              onClick={(e) => {
                                if (!blocked(n)) {
                                  e.stopPropagation()
                                  expand(n)
                                }
                              }}
                            >
                              <Icon name={rtl ? 'left' : 'right'} size={15} />
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                  {windowed && <div style={{ height: (group.length - end) * rowHeight }} />}
                </div>
              ))
            )}
          </div>
          {multiple && (
            <div className="au-pick-summary">
              <span>
                {t('已选', 'Selected')} {current.length}
                {maxCount != null ? ' / ' + maxCount : ''}
              </span>
              <button type="button" onClick={() => close(true)}>
                {t('完成', 'Done')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
function renderPicker(props: SelectProps, ref: ForwardedRef<HTMLSelectElement>, tree: boolean) {
  if (props.mode === 'multiple') {
    const { mode: _mode, value, defaultValue, onChange, ...rest } = props
    return (
      <Picker
        {...rest}
        fieldRef={ref}
        variant={tree ? 'treemulti' : 'multi'}
        keys={value}
        initial={defaultValue}
        onChoose={(keys) => onChange?.(keys)}
      />
    )
  }
  const { mode: _mode, value, defaultValue, onChange, ...rest } = props
  return (
    <Picker
      {...rest}
      fieldRef={ref}
      variant={tree ? 'tree' : 'single'}
      keys={value === undefined ? undefined : [value]}
      initial={defaultValue === undefined ? undefined : [defaultValue]}
      onChoose={(keys) => onChange?.(keys[0] ?? '')}
    />
  )
}
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(props, ref) {
  return renderPicker(props, ref, false)
})
export const MultiSelect = forwardRef<HTMLSelectElement, MultiSelectProps>(
  function MultiSelect(props, ref) {
    return renderPicker({ ...props, mode: 'multiple' }, ref, false)
  },
)
export const TreeSelect = forwardRef<HTMLSelectElement, TreeSelectProps>(function TreeSelect(props, ref) {
  return renderPicker(props, ref, true)
})
export function Cascader({ value, defaultValue, onChange, ...p }: CascaderProps) {
  const path = (v?: string[]) => (v === undefined ? undefined : v.length ? [JSON.stringify(v)] : [])
  return (
    <Picker
      {...p}
      variant="cascade"
      keys={path(value)}
      initial={path(defaultValue)}
      onChoose={(keys) => onChange?.(keys.length ? JSON.parse(keys[0]) : [])}
    />
  )
}
export type Attribute = {
  value: string
  label: string
  options: readonly TreeOption[]
  disabled?: boolean
}
export type AttributeValue = { field: string; operator: 'is' | 'not'; values: string[] }
export type AttributeSelectProps = Control<AttributeValue> & {
  fields: readonly Attribute[]
  disabled?: boolean
  name?: string
  className?: string
}
export function AttributeSelect({
  fields,
  value,
  defaultValue,
  onChange,
  disabled,
  name,
  className,
}: AttributeSelectProps) {
  const { t } = useTheme()
  const initial = useMemo(
    () =>
      defaultValue ?? {
        field: fields.find((f) => !f.disabled)?.value ?? '',
        operator: 'is' as const,
        values: [],
      },
    [fields, defaultValue],
  )
  const [local, set] = useState(initial),
    raw = value ?? local
  const field = fields.find((x) => x.value === raw.field && !x.disabled)
  const allowed = new Set(
    indexOptions(field?.options ?? [], 'multi')
      .filter((o) => !o.disabled)
      .map((o) => o.key),
  )
  const v = { ...raw, values: raw.values.filter((k) => allowed.has(k)) }
  const root = useRef<HTMLDivElement>(null)
  useFormReset(root, () => set(initial))
  function change(next: AttributeValue) {
    if (value === undefined) set(next)
    onChange?.(next)
  }
  return (
    <div className={cx('au-attributes', className)} ref={root}>
      <Select
        aria-label={t('属性', 'Attribute')}
        value={v.field}
        disabled={disabled}
        options={fields}
        onChange={(field) => change({ ...v, field, values: [] })}
      />
      <Select
        aria-label={t('条件', 'Operator')}
        value={v.operator}
        disabled={disabled}
        options={[
          { value: 'is', label: t('属于', 'Is any of') },
          { value: 'not', label: t('不属于', 'Is not') },
        ]}
        onChange={(op) => change({ ...v, operator: op === 'not' ? 'not' : 'is' })}
      />
      <MultiSelect
        aria-label={t('属性值', 'Values')}
        allowClear
        showSearch
        disabled={disabled || !field}
        value={v.values}
        options={field?.options ?? []}
        onChange={(values) => change({ ...v, values })}
      />
      {name && field && <input type="hidden" name={name} value={JSON.stringify(v)} disabled={disabled} />}
    </div>
  )
}
