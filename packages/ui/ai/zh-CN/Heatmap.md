# Heatmap · 热力图

比较矩阵中的数值，保留每格读数。null 表示无数据。

## 使用示例

```tsx
import { ThemeProvider, Heatmap } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Heatmap
        title="Visits"
        columns={['Mon', 'Tue', 'Wed']}
        rows={[
          { label: 'East', values: [15, 6, 3] },
          { label: 'West', values: [4, 12, 18] },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `string` | 是 | — | 标题内容。 |
| `columns` | `readonly string[]` | 是 | — | 按顺序提供热力图列名。 |
| `rows` | `readonly { label: string; values: readonly (number \| null)[]; }[]` | 是 | — | 行标题和与列对应的数值，null 表示缺少数据。 |
| `onSelect` | `((row: number, column: number, value: number) => void)` | 否 | — | 选中时接收行索引、列索引和对应数值。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
