# Table · Table

Track selection by rowKey. Use fixed row heights for two-axis virtualization.

## Usage

```tsx
import { ThemeProvider, Table } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Table
        rowKey="id"
        columns={[
          { title: 'Item', dataIndex: 'name', sorter: true },
          { title: 'Stock', dataIndex: 'qty', align: 'right', sorter: true },
        ]}
        dataSource={[
          { id: 1, name: 'Compass', qty: 16 },
          { id: 2, name: 'Map', qty: 8 },
        ]}
        rowSelection={{}}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `columns` | `readonly Column<T>[]` | Yes | — | Column definitions. Give computed columns and repeated fields their own stable keys. |
| `dataSource` | `readonly T[]` | Yes | — | Rows to display. In remote mode pass only the current, already sorted and filtered page. |
| `rowKey` | `keyof T \| ((record: T) => React.Key)` | No | Record key, then id | Stable and unique, default key or id. Never resolved from a page index. |
| `rowSelection` | `TableSelection<T>` | No | No selection column | Configures row selection and disabled rows. Store selectedRowKeys across pages when controlled. |
| `activeRowKey` | `React.Key \| null` | No | — | Highlights the current row independently of bulk selection. |
| `onRowClick` | `((record: T, index: number) => void)` | No | — | Receives the record and index on a row click. Keep persistent selection by row key. |
| `onSortChange` | `((key: string, order: SortOrder \| null) => void)` | No | — | Fires only for user-initiated sorting. A null order clears the sort. |
| `remote` | `boolean` | No | `false` | Server supplies one page, already sorted and filtered. Pass pagination.total for navigation. |
| `sort` | `TableSort \| null` | No | Internal, initially unsorted | Omit for internal sorting. Pass null to control an unsorted table. |
| `filters` | `Readonly<Record<string, FilterValue \| undefined>>` | No | Internal, initially unfiltered | Omit for internal filters. An empty record clears controlled filters. |
| `onFilterChange` | `((filters: TableFilters) => void)` | No | — | Receives the next set of column filters after a user change. |
| `onQueryChange` | `((query: TableQuery, reason: TableQueryReason) => void)` | No | — | One event per user action, including page reset after sorting or filtering. |
| `pagination` | `boolean \| TablePagination` | No | `false` | Off by default. Header selects only eligible rows on this page. |
| `virtual` | `boolean` | No | `false` | Windows body rows and wide columns. Keep cells at a fixed height. |
| `height` | `number` | No | 480 px for virtual rows, otherwise auto | Body height in CSS pixels, excluding the header. |
| `size` | `"small" \| "medium" \| "large"` | No | Inherited from the current provider | Overrides the control size inherited from ThemeProvider. |
| `rowHeight` | `number` | No | Virtual/regular height in px by size: 32/38, 40/48, 52/60 | Fixed row height in pixels. Keep virtualized rows at this exact height. |
| `overscan` | `number` | No | `4` | Extra rows rendered outside the viewport. Larger values mount more elements. |
| `loading` | `boolean` | No | Not loading | Shows a loading indicator. |
| `emptyText` | `React.ReactNode` | No | No data | Content displayed when there are no matching records. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type Column<T extends object> = ColumnBase<T> &
  (
    | FieldColumn<T>
    | {
        dataIndex?: undefined
        render?: (value: undefined, record: T, index: number) => React.ReactNode
      }
  )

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

type FilterValue = string | number | boolean

type FieldColumn<T extends object> = {
  [K in keyof T]-?: {
    dataIndex: K
    render?: (value: T[K], record: T, index: number) => React.ReactNode
  }
}[keyof T]

interface TableSelection<T extends object> {
  /** Controlled owners may retain keys for remote pages missing from dataSource. */
  selectedRowKeys?: readonly React.Key[]
  defaultSelectedRowKeys?: readonly React.Key[]
  /** Keys keep selection order. Records cover only the current dataSource, in source order. */
  onChange?: (keys: React.Key[], records: T[]) => void
  disabled?: (record: T) => boolean
}

type SortOrder = 'ascend' | 'descend'

interface TableSort {
  key: string
  order: SortOrder
}

type TableFilters = Readonly<Record<string, FilterValue | undefined>>

interface TableQuery {
  /** One-based, including when remote is enabled. */
  current: number
  pageSize: number
  sort: TableSort | null
  filters: TableFilters
}

type TableQueryReason = 'page' | 'sort' | 'filter'

interface TablePagination {
  /** Number of matching server records across all pages in remote mode. */
  total?: number
  pageSize?: number
  current?: number
  defaultCurrent?: number
  onChange?: (page: number, pageSize: number) => void
}
```

## Notes

- Check empty data, long copy and localized number formats.
- Manage selectedRowKeys in the app across server pages. Records in the callback include only keys available in dataSource. onSortChange receives the column key and the direction or null to clear sorting.
- Use a unique, stable rowKey. Keep rowSelection separate from activeRowKey. With pagination the header selects eligible records on the current page.
- Virtual windows use fixed pixel heights. Set numeric column widths and truncate long cells or provide a detail view. Keep large arrays stable between renders.
- Set remote, pagination.total, sort and filters for server data. Issue requests once through onQueryChange and reject stale responses. Larger column priority wins on narrow screens. Set hidden to omit a column.
- The example row count is illustrative. Measure performance on target hardware with representative data.

## Pinned columns and virtualization

```tsx
import { Table, ThemeProvider, type Column } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

type Row = { id: number; label: string; count: number; zone: string }
const rows: Row[] = Array.from({ length: 10000 }, (_, id) => ({
  id,
  label: 'Item ' + id,
  count: id % 101,
  zone: id % 2 ? 'A' : 'B',
}))
const columns: Column<Row>[] = [
  { title: 'ID', dataIndex: 'id', fixed: 'left', width: 88 },
  { title: 'Name', dataIndex: 'label', width: 210 },
  {
    title: 'Area',
    dataIndex: 'zone',
    filters: [
      { text: 'A', value: 'A' },
      { text: 'B', value: 'B' },
    ],
  },
  { title: 'Stock', dataIndex: 'count', sorter: true, align: 'right' },
]

export function Stock() {
  return (
    <ThemeProvider theme="amber" locale="en-US">
      <Table
        columns={columns}
        dataSource={rows}
        rowKey="id"
        virtual
        height={440}
        rowHeight={40}
        overscan={4}
        rowSelection={{ defaultSelectedRowKeys: [2] }}
      />
    </ThemeProvider>
  )
}
```

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
