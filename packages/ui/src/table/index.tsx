import * as React from 'react'
import { useTheme } from '../provider'

export type FilterValue = string | number | boolean
export type SortOrder = 'ascend' | 'descend'
export interface TableSort {
  key: string
  order: SortOrder
}
export type TableFilters = Readonly<Record<string, FilterValue | undefined>>
export interface TableQuery {
  /** One-based, including when remote is enabled. */
  current: number
  pageSize: number
  sort: TableSort | null
  filters: TableFilters
}
export type TableQueryReason = 'page' | 'sort' | 'filter'
interface ColumnBase<T extends object> {
  /** Set a unique key for computed columns or multiple uses of the same field. */
  key?: string
  title: React.ReactNode
  ariaLabel?: string
  /** Set a finite priority to allow automatic hiding when space runs out.
   * Higher numbers are kept longer. Omit for an essential column. */
  priority?: number
  /** Explicitly omit this column from the layout at every width. */
  hidden?: boolean
  width?: number
  align?: 'left' | 'center' | 'right'
  /** Pins pause when the scroll region would have less than 128px left for content. */
  fixed?: 'left' | 'right'
  sorter?: boolean | ((a: T, b: T) => number)
  filters?: readonly { text: string; value: FilterValue }[]
  onFilter?: (value: FilterValue, record: T) => boolean
}
type FieldColumn<T extends object> = {
  [K in keyof T]-?: {
    dataIndex: K
    render?: (value: T[K], record: T, index: number) => React.ReactNode
  }
}[keyof T]
/** A data column infers its value from dataIndex. Computed columns receive undefined. */
export type Column<T extends object> = ColumnBase<T> &
  (
    | FieldColumn<T>
    | {
        dataIndex?: undefined
        render?: (value: undefined, record: T, index: number) => React.ReactNode
      }
  )
export interface TableSelection<T extends object> {
  /** Controlled owners may retain keys for remote pages missing from dataSource. */
  selectedRowKeys?: readonly React.Key[]
  defaultSelectedRowKeys?: readonly React.Key[]
  /** Keys keep selection order. Records cover only the current dataSource, in source order. */
  onChange?: (keys: React.Key[], records: T[]) => void
  disabled?: (record: T) => boolean
}
export interface TablePagination {
  /** Number of matching server records across all pages in remote mode. */
  total?: number
  pageSize?: number
  current?: number
  defaultCurrent?: number
  onChange?: (page: number, pageSize: number) => void
}
export interface TableProps<T extends object> {
  columns: readonly Column<T>[]
  dataSource: readonly T[]
  /** Stable and unique, default key or id. Never resolved from a page index. */
  rowKey?: keyof T | ((record: T) => React.Key)
  rowSelection?: TableSelection<T>
  activeRowKey?: React.Key | null
  onRowClick?: (record: T, index: number) => void
  /** Fires only for user-initiated sorting. A null order clears the sort. */
  onSortChange?: (key: string, order: SortOrder | null) => void
  /** Server supplies one page, already sorted and filtered. Pass pagination.total for navigation. */
  remote?: boolean
  /** Omit for internal sorting. Pass null to control an unsorted table. */
  sort?: TableSort | null
  /** Omit for internal filters. An empty record clears controlled filters. */
  filters?: TableFilters
  onFilterChange?: (filters: TableFilters) => void
  /** One event per user action, including page reset after sorting or filtering. */
  onQueryChange?: (query: TableQuery, reason: TableQueryReason) => void
  /** Off by default. Header selects only eligible rows on this page. */
  pagination?: boolean | TablePagination
  /** Virtualizes rows and wide body columns. Requires fixed-height cells. */
  virtual?: boolean
  /** Body height in CSS pixels. Header is separate. */
  height?: number
  size?: 'small' | 'medium' | 'large'
  rowHeight?: number
  overscan?: number
  loading?: boolean
  emptyText?: React.ReactNode
  className?: string
  style?: React.CSSProperties
  'aria-label'?: string
}

type Row<T> = { key: React.Key; data: T }
type Cell<T extends object> = {
  id: string
  col: Column<T>
  index: number
  width: number
  offset: number
  pin: number
}

function size(v: number | undefined, fallback: number, min = 1) {
  return v != null && Number.isFinite(v) ? Math.max(min, Math.floor(v)) : fallback
}

// A React ref can outlive its row. Keep these functions independent of
// callbacks and row data so a retained ref cannot hold a page of records.
// The selection belongs to the table, not to an enclosing form. Changing
// a check state also changes the target of a native HTMLFormElement.reset().
function checkboxRef(checked: boolean, mixed: boolean) {
  return (input: HTMLInputElement | null) => {
    if (!input) return
    input.defaultChecked = checked
    input.indeterminate = mixed
  }
}
const setMixed = checkboxRef(false, true)
const setChecked = checkboxRef(true, false)
const clearChecked = checkboxRef(false, false)

function selectFilterOption(el: HTMLOptionElement | null) {
  if (el) el.defaultSelected = true
}
function clearFilterOption(el: HTMLOptionElement | null) {
  if (el) el.defaultSelected = false
}

function Check({ mixed, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { mixed?: boolean }) {
  return (
    <input
      {...props}
      type="checkbox"
      ref={mixed ? setMixed : props.checked ? setChecked : clearChecked}
      onChange={(event) => {
        if (mixed) event.currentTarget.indeterminate = true
        props.onChange?.(event)
      }}
      aria-checked={mixed ? 'mixed' : props.checked}
    />
  )
}

const minScrollableWidth = 128
const keyWidth = 44
const headerHeights = { small: 40, medium: 48, large: 56 } as const
const getField = <T extends object>(record: T, col: Column<T>) =>
  col.dataIndex === undefined ? undefined : record[col.dataIndex]
const isInteractive = (el: EventTarget) =>
  el instanceof Element &&
  !!el.closest(
    'input,select,textarea,button,a,summary,label,[contenteditable],[role="button"],[role="listbox"],[role="option"],[data-stop-row]',
  )
const compare = (a: unknown, b: unknown, collator: Intl.Collator) => {
  if (a === b) return 0
  if (a == null) return 1
  if (b == null) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  return collator.compare(String(a), String(b))
}

// Keep all headers mounted, including their keyboard-accessible filter and sort
// controls. Body cells outside the horizontal window become single colspans.
function cellWindow<T extends object>(
  columns: Cell<T>[],
  enabled: boolean,
  left: number,
  width: number,
  focus?: number,
) {
  const out: (Cell<T> | number)[] = []
  let gap = 0
  for (const cell of columns) {
    if (
      enabled &&
      !cell.col.fixed &&
      cell.index !== focus &&
      (cell.offset + cell.width < left - 140 || cell.offset > left + width + 140)
    ) {
      gap++
      continue
    }
    if (gap) {
      out.push(gap)
      gap = 0
    }
    out.push(cell)
  }
  if (gap) out.push(gap)
  return out
}

function cellStyle<T extends object>(cell: Cell<T>, releasePins: boolean): React.CSSProperties {
  const { col, pin } = cell
  return { textAlign: col.align, ...(col.fixed && !releasePins ? { [col.fixed]: pin } : {}) }
}

export function Table<T extends object>({
  dataSource,
  columns,
  rowKey,
  rowSelection,
  pagination = false,
  remote = false,
  sort: controlledSort,
  filters: controlledFilters,
  onFilterChange,
  onQueryChange,
  activeRowKey,
  onRowClick,
  onSortChange,
  virtual = false,
  height,
  rowHeight,
  size: localSize,
  overscan,
  loading,
  emptyText,
  className,
  style,
  'aria-label': label,
}: TableProps<T>) {
  const { locale, t, dir, number, size: globalSize } = useTheme()
  const density = localSize ?? globalSize
  const rtl = dir === 'rtl'
  const headerHeight = headerHeights[density]
  const h = size(
    rowHeight,
    density === 'small'
      ? virtual
        ? 32
        : 38
      : density === 'large'
        ? virtual
          ? 52
          : 60
        : virtual
          ? 40
          : 48,
    32,
  )
  const bodyHeight = height !== undefined || virtual ? size(height, 480, h) : undefined
  const buffer = size(overscan, 4, 0)
  const [internalSort, setSort] = React.useState<TableSort | null>(null)
  const sort = controlledSort === undefined ? internalSort : controlledSort
  const [internalFilters, setFilter] = React.useState<TableFilters>({})
  const filters = controlledFilters ?? internalFilters
  const filter = React.useMemo(() => new Map(Object.entries(filters)), [filters])
  const pages = typeof pagination === 'object' ? pagination : undefined
  const pageSize = size(pages?.pageSize, 10)
  const [localPage, setPage] = React.useState(() => size(pages?.defaultCurrent, 1))
  const [storedKeys, setStoredKeys] = React.useState<readonly React.Key[]>(
    () => rowSelection?.defaultSelectedRowKeys ?? [],
  )
  const selection = rowSelection?.selectedRowKeys ?? storedKeys
  const selected = React.useMemo(() => new Set(selection), [selection])
  const viewport = React.useRef<HTMLDivElement>(null)
  const [position, setPosition] = React.useState({ x: 0, y: 0 })
  const [viewportWidth, setWidth] = React.useState(0)
  const [focus, setFocus] = React.useState<{
    key: React.Key
    cell?: number
  } | null>(null)
  React.useEffect(() => {
    const el = viewport.current!
    const measure = () => setWidth(el.clientWidth)
    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const rows = React.useMemo<Row<T>[]>(
    () =>
      dataSource.map((data) => {
        const key =
          typeof rowKey === 'function'
            ? rowKey(data)
            : rowKey != null
              ? data[rowKey]
              : ((data as { key?: React.Key }).key ?? (data as { id?: React.Key }).id)
        if (typeof key !== 'string' && typeof key !== 'number' && typeof key !== 'bigint')
          throw new Error('Table requires a stable rowKey, key or id.')
        return { data, key }
      }),
    [dataSource, rowKey],
  )

  const controlled = rowSelection?.selectedRowKeys !== undefined
  // Only a source replacement invalidates local selections. Sorting, local
  // filters and pagination merely change which rows happen to be visible.
  React.useEffect(() => {
    if (controlled || remote) return
    setStoredKeys((previous) => {
      if (!previous.length) return previous
      const missing = new Set(previous)
      for (const row of rows) {
        missing.delete(row.key)
        if (!missing.size) return previous
      }
      return previous.filter((key) => !missing.has(key))
    })
  }, [rows, controlled, remote])

  const checkWidth = rowSelection ? keyWidth : 0
  // Querying uses all columns, independent of layout, so a resize does not
  // invalidate sorting/filtering or silently drop a constraint.
  const definitions = React.useMemo(
    () =>
      columns.map((col, idx) => ({
        col,
        id: col.key ?? String(col.dataIndex ?? idx),
        sourceIndex: idx,
        minWidth: size(col.width, 144, 48),
      })),
    [columns],
  )
  const plan = React.useMemo(() => {
    const placement = (col: Column<T>) =>
      (rtl ? -1 : 1) * (col.fixed === 'left' ? -1 : col.fixed === 'right' ? 1 : 0)
    const ordered = definitions
      .filter((item) => !item.col.hidden)
      .sort((a, b) => placement(a.col) - placement(b.col))
    const base = ordered.reduce((sum, item) => sum + item.minWidth, checkWidth)
    const optional = ordered
      .filter((item) => Number.isFinite(item.col.priority))
      .sort((a, b) => a.col.priority! - b.col.priority! || b.sourceIndex - a.sourceIndex)
    return { ordered, base, optional }
  }, [definitions, rtl, checkWidth])
  const layout = React.useMemo(() => {
    let { base, ordered } = plan
    if (viewportWidth > 0 && base > viewportWidth && plan.optional.length) {
      const dropped = new Set<string>()
      for (const item of plan.optional) {
        if (base <= viewportWidth || dropped.size >= ordered.length - 1) break
        dropped.add(item.id)
        base -= item.minWidth
      }
      ordered = ordered.filter((item) => !dropped.has(item.id))
    }
    const stretch = ordered.filter(({ col }) => !col.fixed && col.width == null)
    const elastic = stretch.length ? stretch : ordered.filter(({ col }) => !col.fixed)
    const targets = new Set(elastic.length ? elastic : ordered)
    const extra = Math.max(0, viewportWidth - base)
    let offset = checkWidth
    let left = 0,
      right = 0
    const cells = ordered.map((entry, index) => {
      const width = entry.minWidth + (targets.has(entry) ? extra / targets.size : 0)
      if (entry.col.fixed === 'left') left += width
      if (entry.col.fixed === 'right') right += width
      const cell = {
        ...entry,
        index,
        width,
        offset,
        pin:
          entry.col.fixed === (rtl ? 'left' : 'right')
            ? Math.max(base, viewportWidth) - offset - width
            : offset,
      }
      offset += width
      return cell
    })
    // Keep declared ordering and virtual-window retention unchanged. Only
    // horizontal stickiness is conditional, never the checkbox or header top.
    const releasePins =
      viewportWidth > 0 &&
      base > viewportWidth &&
      left + right > 0 &&
      viewportWidth - checkWidth - left - right < minScrollableWidth
    return {
      width: Math.max(base, viewportWidth),
      cells,
      releasePins,
      left: (releasePins ? 0 : left) + (rtl ? 0 : checkWidth),
      right: (releasePins ? 0 : right) + (rtl ? checkWidth : 0),
    }
  }, [plan, checkWidth, viewportWidth, rtl])
  // Moving a focused action out of the sticky region must not leave it
  // hidden beyond the scroll edge. Do not interfere with normal scrolling.
  React.useEffect(() => {
    const region = viewport.current
    const active = region?.ownerDocument.activeElement
    if (
      !region ||
      !active ||
      !region.contains(active) ||
      !active.closest('[data-column]') ||
      active.closest('[data-fixed]')
    )
      return
    const box = region.getBoundingClientRect()
    const target = active.getBoundingClientRect()
    const start = box.left + region.clientLeft + layout.left
    const end = box.left + region.clientLeft + viewportWidth - layout.right
    if (target.left < start) region.scrollLeft += target.left - start
    else if (target.right > end) region.scrollLeft += target.right - end
  }, [viewportWidth, layout.left, layout.right])
  // A narrow container may hide a sorting or filtering column. Keep its
  // constraint visible and removable instead of trapping users in a subset.
  const collapsed = React.useMemo(() => {
    if (plan.ordered.length === layout.cells.length) return []
    const shown = new Set(layout.cells.map((cell) => cell.id))
    return plan.ordered.filter(
      (item) =>
        !shown.has(item.id) &&
        (item.id === sort?.key ||
          item.col.filters?.some((option) => option.value === filter.get(item.id))),
    )
  }, [layout.cells, plan.ordered, sort?.key, filter])
  const filtered = React.useMemo(() => {
    if (remote) return rows
    const activeFilters = definitions.filter(
      (c) => filter.has(c.id) && c.col.filters?.some((f) => f.value === filter.get(c.id)),
    )
    const result = activeFilters.length
      ? rows.filter(({ data }) =>
          activeFilters.every(({ id, col }) => {
            const value = filter.get(id)!
            return col.onFilter ? col.onFilter(value, data) : getField(data, col) === value
          }),
        )
      : rows
    const col = sort && definitions.find((c) => c.id === sort.key)?.col
    if (!col?.sorter || !sort) return result
    const compareRows = col.sorter
    const collator = new Intl.Collator(locale, { numeric: true })
    const direction = sort.order === 'ascend' ? 1 : -1
    return [...result].sort(
      ({ data: a }, { data: b }) =>
        direction *
        (typeof compareRows === 'function'
          ? compareRows(a, b)
          : compare(getField(a, col), getField(b, col), collator)),
    )
  }, [rows, definitions, sort, filter, locale, remote])

  const requested = pagination ? size(pages?.current, localPage) : 1
  const unknownTotal =
    !!pagination &&
    remote &&
    (pages?.total === undefined || !Number.isFinite(pages.total) || pages.total < 0)
  const total = remote ? size(pages?.total, filtered.length, 0) : filtered.length
  const totalPages = unknownTotal
    ? requested + (rows.length >= pageSize ? 1 : 0)
    : Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(requested, totalPages)
  const offset = (current - 1) * pageSize
  const paged = !!pagination
  const canSelect = !!rowSelection
  const visible = React.useMemo(
    () => (paged && !remote ? filtered.slice(offset, offset + pageSize) : filtered),
    [paged, filtered, offset, pageSize, remote],
  )
  const disabled = rowSelection?.disabled
  const eligible = React.useMemo(
    () => (!canSelect ? [] : disabled ? visible.filter((r) => !disabled(r.data)) : visible),
    [visible, canSelect, disabled],
  )
  const selectedCount = React.useMemo(() => {
    let count = 0
    if (selected.size) for (const row of eligible) if (selected.has(row.key)) count++
    return count
  }, [eligible, selected])
  function updateSelection(checked: boolean, items: Row<T>[]) {
    const next = new Set(selected)
    for (const row of items) {
      if (checked) next.add(row.key)
      else next.delete(row.key)
    }
    const keys = Array.from(next)
    if (rowSelection?.selectedRowKeys === undefined) setStoredKeys(keys)
    rowSelection?.onChange?.(
      keys,
      rows.filter((r) => next.has(r.key)).map((r) => r.data),
    )
  }
  function move(page: number, reason: TableQueryReason = 'page', nextSort = sort, nextFilters = filters) {
    if (reason === 'page' && page === current) return
    onQueryChange?.({ current: page, pageSize, sort: nextSort, filters: nextFilters }, reason)
    if (pagination && (page !== current || pages?.current === undefined)) {
      if (pages?.current === undefined) setPage(page)
      if (current !== page) pages?.onChange?.(page, pageSize)
    }
    if (viewport.current) viewport.current.scrollTop = 0
    setPosition((p) => ({ ...p, y: 0 }))
  }

  function sortBy(id: string, clear = false) {
    const direction = clear
      ? null
      : sort?.key !== id
        ? 'ascend'
        : sort.order === 'ascend'
          ? 'descend'
          : null
    const next: TableSort | null = direction ? { key: id, order: direction } : null
    if (controlledSort === undefined) setSort(next)
    onSortChange?.(id, direction)
    move(1, 'sort', next)
  }
  function filterBy(id: string, value?: FilterValue) {
    const next = new Map(filter)
    if (value === undefined) next.delete(id)
    else next.set(id, value)
    const result = Object.fromEntries(next)
    if (controlledFilters === undefined) setFilter(result)
    onFilterChange?.(result)
    move(1, 'filter', sort, result)
  }
  // Page navigation via a controlled URL/back action also starts at the top.
  // Never reset scroll on a locale or theme render alone.
  React.useEffect(() => {
    if (viewport.current) viewport.current.scrollTop = 0
    setPosition((previous) => (previous.y === 0 ? previous : { ...previous, y: 0 }))
  }, [current, pageSize])
  const top = Math.min(position.y, Math.max(0, h * visible.length - (bodyHeight ?? 0)))
  const from = virtual ? Math.max(0, Math.floor(top / h) - buffer) : 0
  const to = virtual
    ? Math.min(visible.length, Math.ceil((top + bodyHeight!) / h) + buffer)
    : visible.length
  const focusedKey = focus?.key
  const focusIndex = React.useMemo(
    () => (focusedKey != null && virtual ? visible.findIndex((row) => row.key === focusedKey) : -1),
    [focusedKey, visible, virtual],
  )
  const columnCount = Math.max(1, layout.cells.length + (rowSelection ? 1 : 0))
  const horizontal = cellWindow(
    layout.cells,
    virtual && viewportWidth > 0,
    position.x,
    viewportWidth,
    focus?.cell,
  )
  const rowLabel = t('选择行', 'Select row')
  function renderRow(index: number) {
    const row = visible[index]
    const active = row.key === activeRowKey
    const checked = !!rowSelection && selected.has(row.key)
    return (
      <tr
        key={'row:' + typeof row.key + ':' + String(row.key)}
        data-row-key={String(row.key)}
        aria-rowindex={offset + index + 2}
        className="au-table-row"
        data-active={active || undefined}
        data-selected={checked || undefined}
        aria-current={active || undefined}
        tabIndex={onRowClick ? 0 : undefined}
        onFocus={
          virtual
            ? (e) => {
                const cell = (e.target as Element).closest('td')?.dataset.column
                setFocus({
                  key: row.key,
                  cell: cell == null ? undefined : Number(cell),
                })
              }
            : undefined
        }
        onBlur={
          virtual
            ? (e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(null)
              }
            : undefined
        }
        onClick={
          onRowClick
            ? (e) => {
                if (!isInteractive(e.target)) onRowClick(row.data, offset + index)
              }
            : undefined
        }
        onKeyDown={
          onRowClick
            ? (e) => {
                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  onRowClick(row.data, offset + index)
                }
              }
            : undefined
        }
      >
        {rowSelection && (
          <td
            className="au-table-check"
            data-fixed={rtl ? 'right' : 'left'}
            style={rtl ? { right: 0 } : { left: 0 }}
          >
            <Check
              aria-label={rowLabel + ' ' + String(row.key)}
              checked={checked}
              disabled={loading || disabled?.(row.data)}
              onChange={(e) => updateSelection(e.target.checked, [row])}
            />
          </td>
        )}
        {horizontal.map((cell, i) => {
          if (typeof cell === 'number') return <td key={'blank:' + i} colSpan={cell} aria-hidden="true" />
          const { col } = cell
          const value = getField(row.data, col)
          // The discriminant and renderer both come from this same column.
          const render = col.render as
            ((value: T[keyof T] | undefined, row: T, index: number) => React.ReactNode) | undefined
          return (
            <td
              key={'cell:' + cell.id}
              data-column={cell.index}
              data-fixed={layout.releasePins ? undefined : col.fixed}
              style={cellStyle(cell, layout.releasePins)}
            >
              <div className="au-table-value">
                {render ? render(value, row.data, offset + index) : value == null ? '' : String(value)}
              </div>
            </td>
          )
        })}
      </tr>
    )
  }

  // Retain one focused row even when scrolling past its window. This avoids
  // silently dropping keyboard focus while keeping DOM growth bounded.
  const rendered: React.ReactNode[] = []
  function spacers(start: number, end: number) {
    if (end <= start) return
    function space(a: number, b: number) {
      if (b > a)
        rendered.push(
          <tr key={'gap:' + a} aria-hidden="true" className="au-table-gap">
            <td colSpan={columnCount} style={{ height: (b - a) * h }} />
          </tr>,
        )
    }
    if (focusIndex >= start && focusIndex < end) {
      space(start, focusIndex)
      rendered.push(renderRow(focusIndex))
      space(focusIndex + 1, end)
    } else space(start, end)
  }
  spacers(0, from)
  for (let i = from; i < to; i++) rendered.push(renderRow(i))
  spacers(to, visible.length)
  const name = label ?? t('数据表格', 'Data table')
  const span = Math.min(5, totalPages)
  const first = Math.max(1, Math.min(current - 2, totalPages - span + 1))
  return (
    <div
      className={['au-table', className].filter(Boolean).join(' ')}
      style={
        {
          '--au-row-h': h + 'px',
          '--au-thead-h': headerHeight + 'px',
          ...style,
        } as React.CSSProperties
      }
      data-size={density}
      data-virtual={virtual || undefined}
      data-pins-released={layout.releasePins || undefined}
    >
      {collapsed.length > 0 && (
        <div className="au-table-collapsed">
          {collapsed.map(({ col, id }) => {
            const name = col.ariaLabel ?? (typeof col.title === 'string' ? col.title : id)
            const match = col.filters?.find((option) => option.value === filter.get(id))
            return (
              <React.Fragment key={id}>
                {sort?.key === id && (
                  <button
                    type="button"
                    onClick={() => sortBy(id, true)}
                    aria-label={t('清除排序', 'Clear sort') + ' ' + name}
                  >
                    {name} {sort.order === 'ascend' ? '↑' : '↓'} ×
                  </button>
                )}
                {match && (
                  <button
                    type="button"
                    onClick={() => filterBy(id)}
                    aria-label={t('清除筛选', 'Clear filter') + ' ' + name}
                  >
                    {name} · {match.text} ×
                  </button>
                )}
              </React.Fragment>
            )
          })}
        </div>
      )}
      <div
        className="au-table-scroll"
        role="region"
        aria-label={name}
        tabIndex={0}
        ref={viewport}
        style={{
          height: bodyHeight ? bodyHeight + headerHeight : undefined,
          scrollPaddingLeft: layout.left,
          scrollPaddingRight: layout.right,
        }}
        onScroll={
          virtual
            ? (e) => {
                const { scrollLeft, scrollTop } = e.currentTarget
                setPosition({
                  x: Math.abs(scrollLeft),
                  y: Math.max(0, scrollTop),
                })
              }
            : undefined
        }
      >
        <table
          aria-label={name}
          aria-busy={!!loading}
          aria-rowcount={unknownTotal ? -1 : total + 1}
          style={{ width: layout.width }}
        >
          <colgroup>
            {rowSelection && <col style={{ width: checkWidth }} />}
            {layout.cells.map((c) => (
              <col key={c.id} style={{ width: c.width }} />
            ))}
          </colgroup>
          <thead>
            <tr aria-rowindex={1}>
              {rowSelection && (
                <th
                  scope="col"
                  className="au-table-check"
                  data-fixed={rtl ? 'right' : 'left'}
                  style={rtl ? { right: 0 } : { left: 0 }}
                >
                  <Check
                    aria-label={
                      pagination
                        ? t('全选本页', 'Select current page')
                        : t('全选筛选结果', 'Select all filtered rows')
                    }
                    checked={eligible.length > 0 && selectedCount === eligible.length}
                    mixed={selectedCount > 0 && selectedCount < eligible.length}
                    disabled={loading || eligible.length === 0}
                    onChange={(e) => updateSelection(e.target.checked, eligible)}
                  />
                </th>
              )}
              {layout.cells.map((cell) => {
                const { id, col } = cell
                const title = col.ariaLabel ?? (typeof col.title === 'string' ? col.title : id)
                const dir = sort?.key === id ? sort.order : null
                const selectedFilter = col.filters?.findIndex((f) => f.value === filter.get(id)) ?? -1
                return (
                  <th
                    scope="col"
                    key={id}
                    data-column={cell.index}
                    data-fixed={layout.releasePins ? undefined : col.fixed}
                    aria-sort={
                      dir === 'ascend' ? 'ascending' : dir === 'descend' ? 'descending' : undefined
                    }
                    style={cellStyle(cell, layout.releasePins)}
                  >
                    <div
                      className="au-table-head"
                      style={{
                        justifyContent:
                          col.align === 'right'
                            ? 'flex-end'
                            : col.align === 'center'
                              ? 'center'
                              : 'flex-start',
                      }}
                    >
                      {col.sorter ? (
                        <button
                          type="button"
                          className="au-table-order"
                          aria-label={t('排序', 'Sort') + ' ' + title}
                          onClick={() => sortBy(id)}
                        >
                          <span>{col.title}</span>
                          <span aria-hidden="true">
                            {dir === 'ascend' ? '↑' : dir === 'descend' ? '↓' : '↕'}
                          </span>
                        </button>
                      ) : (
                        <span>{col.title}</span>
                      )}
                      {!!col.filters?.length && (
                        <label
                          className="au-table-filter"
                          data-enabled={selectedFilter >= 0 || undefined}
                          title={
                            selectedFilter >= 0
                              ? col.filters[selectedFilter].text
                              : t('筛选', 'Filter') + ' ' + title
                          }
                        >
                          <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
                            <path d="M2 3h12L9.5 8v4l-3 1V8Z" fill="currentColor" />
                          </svg>
                          <select
                            aria-label={t('筛选', 'Filter') + ' ' + title}
                            value={selectedFilter}
                            onChange={(e) => filterBy(id, col.filters![Number(e.target.value)]?.value)}
                          >
                            <option
                              value={-1}
                              ref={selectedFilter === -1 ? selectFilterOption : clearFilterOption}
                            >
                              {t('全部', 'All')}
                            </option>
                            {col.filters.map((item, i) => (
                              <option
                                key={i}
                                value={i}
                                ref={selectedFilter === i ? selectFilterOption : clearFilterOption}
                              >
                                {item.text}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {rendered}
            {!visible.length && !loading && (
              <tr>
                <td className="au-table-empty" colSpan={columnCount}>
                  {emptyText ?? t('暂无数据', 'No data')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {loading && (
        <div role="status" className="au-table-loading">
          {t('正在加载…', 'Loading…')}
        </div>
      )}
      {pagination && (
        <nav className="au-table-pager" aria-label={t('表格分页', 'Table pages')}>
          <span>
            {unknownTotal
              ? t('第 {page} 页', 'Page {page}').replace('{page}', number(current))
              : t('共 {count} 条', '{count} records').replace('{count}', number(total))}
          </span>
          <button
            type="button"
            aria-label={t('上一页', 'Previous page')}
            disabled={current === 1}
            onClick={() => move(current - 1)}
          >
            ‹
          </button>
          {Array.from({ length: span }, (_, i) => first + i).map((page) => (
            <button
              key={page}
              type="button"
              aria-label={t('第 {page} 页', 'Page {page}').replace('{page}', number(page))}
              aria-current={current === page ? 'page' : undefined}
              onClick={() => move(page)}
            >
              {number(page)}
            </button>
          ))}
          <button
            type="button"
            aria-label={t('下一页', 'Next page')}
            disabled={current === totalPages}
            onClick={() => move(current + 1)}
          >
            ›
          </button>
        </nav>
      )}
    </div>
  )
}
