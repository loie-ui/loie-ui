# TableToolbar · 表格工具栏

传入跨页选中的全部键。移除筛选时，宿主用回调中的筛选键和第一页页码发起一次查询。左右方向键可以切换操作。

## 使用示例

```tsx
import { ThemeProvider, TableToolbar, CopyButton } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <TableToolbar
        filters={[{ key: 'team', label: 'Design' }]}
        selectedKeys={['A15', 'B02']}
        actions={(keys) => <CopyButton text={keys.join(', ')}>Copy IDs</CopyButton>}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `filters` | `readonly { key: string; label: string; }[]` | 否 | `[]` | 当前筛选标签的键和名称，实际查询由宿主维护。 |
| `onRemoveFilter` | `((key: string, page: 1) => void)` | 否 | — | 接收要移除的筛选键和页码 1，按新条件一次刷新。 |
| `onClearFilters` | `((page: 1) => void)` | 否 | — | 清空筛选时返回页码 1。由宿主更新条件和数据。 |
| `selectedKeys` | `readonly K[]` | 否 | `[]` | 完整的跨页选中键，包含当前页以外的记录。 |
| `onClearSelection` | `(() => void)` | 否 | — | 请求清除全部选中键，包括其他页。 |
| `actions` | `React.ReactNode \| ((keys: readonly K[]) => React.ReactNode)` | 否 | — | 操作节点或接收完整选中键列表的渲染函数。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `size` | `ComponentSize` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type ComponentSize = 'small' | 'medium' | 'large'
```

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
