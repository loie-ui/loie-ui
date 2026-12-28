# Table · 表格

按 rowKey 跟踪选择。大数据启用固定行高的双向虚拟滚动。

## 使用示例

```tsx
import { ThemeProvider, Table } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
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

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `columns` | `readonly Column<T>[]` | 是 | — | 列定义。计算列或重复字段需要独立且稳定的 key。 |
| `dataSource` | `readonly T[]` | 是 | — | 表格行数据。远程模式只传当前页，排序和筛选由服务端完成。 |
| `rowKey` | `keyof T \| ((record: T) => React.Key)` | 否 | 依次使用记录的 key、id | 稳定且唯一的行标识。使用字段名或返回键的函数，不能用页内索引代替。 |
| `rowSelection` | `TableSelection<T>` | 否 | 不显示勾选框 | 配置行勾选、禁用规则和跨页选中键。受控时回写 selectedRowKeys。 |
| `activeRowKey` | `React.Key \| null` | 否 | — | 高亮当前查看的行，与批量勾选的行分开。 |
| `onRowClick` | `((record: T, index: number) => void)` | 否 | — | 点击数据行时接收记录和行索引。使用 rowKey 保存选择。 |
| `onSortChange` | `((key: string, order: SortOrder \| null) => void)` | 否 | — | 用户排序后接收列键和方向，方向为 null 时清除排序。 |
| `remote` | `boolean` | 否 | `false` | 数据已在服务端分页、排序和筛选。通过 pagination.total 告知总数。 |
| `sort` | `TableSort \| null` | 否 | 内部管理，初始无排序 | 受控排序。传 null 明确取消排序，省略时由表格管理。 |
| `filters` | `Readonly<Record<string, FilterValue \| undefined>>` | 否 | 内部管理，初始无筛选 | 按列键设置受控筛选值，传空对象清除条件。 |
| `onFilterChange` | `((filters: TableFilters) => void)` | 否 | — | 用户更改筛选时返回下一组列筛选条件。 |
| `onQueryChange` | `((query: TableQuery, reason: TableQueryReason) => void)` | 否 | — | 一次操作返回一次合并查询和变更原因，加载远程数据时从这里发起请求。 |
| `pagination` | `boolean \| TablePagination` | 否 | `false` | 开启分页或配置页码、每页条数和总数。表头全选仅选择本页可选行。 |
| `virtual` | `boolean` | 否 | `false` | 按需渲染可见行和宽表体列。单元格应保持固定高度。 |
| `height` | `number` | 否 | 虚拟模式 480 px，普通模式自适应 | 表体高度，单位为 CSS 像素，表头另计。 |
| `size` | `"small" \| "medium" \| "large"` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `rowHeight` | `number` | 否 | 虚拟/普通行高（px）按小、中、大分别为 32/38、40/48、52/60 | 固定行高，单位为像素。虚拟滚动要求实际行高一致。 |
| `overscan` | `number` | 否 | `4` | 可见范围外额外渲染的行数，增大会同时挂载更多节点。 |
| `loading` | `boolean` | 否 | 不显示加载状态 | 显示加载状态。 |
| `emptyText` | `React.ReactNode` | 否 | 暂无数据 | 没有匹配记录时显示的内容。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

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

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。
- 跨服务端分页时由应用保存 selectedRowKeys。回调记录只包含当前 dataSource 中可解析的对象。用户调整排序时 onSortChange 返回列标识和排序方向，取消排序为 null。
- 使用稳定且唯一的 rowKey。选中状态由 rowSelection 管理，当前记录使用 activeRowKey。分页时表头只勾选当前页符合条件的记录。
- 虚拟滚动按固定像素行高计算窗口。提供数值列宽，长文本截断或移至详情区域。不要在渲染期间重复创建大数据数组。
- 服务端模式设置 remote、pagination.total，监听 onQueryChange 统一发起请求。传入 sort 和 filters 同步查询，防止旧响应覆盖新页。窄屏优先保留 priority 较大的列，hidden 强制隐藏。
- 大数据量示例中的条数仅用于演示，性能应在目标设备和真实数据下验证。

## 固定列与虚拟滚动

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

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
