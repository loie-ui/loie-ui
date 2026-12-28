# List · 列表

用 renderItem 定制内容。列表可重排时请传入稳定的 itemKey。

## 使用示例

```tsx
import { ThemeProvider, List } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <List
        ordered
        items={['Meadow', 'Coast', 'Summit']}
        itemKey={(item) => item}
        renderItem={(item) => item}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | 是 | — | 传给 renderItem 的原始数据。 |
| `renderItem` | `(item: T, index: number) => React.ReactNode` | 是 | — | 接收数据项和索引，返回该行内容。 |
| `itemKey` | `((item: T, index: number) => React.Key)` | 否 | 数组下标 | 按记录返回唯一且稳定的 React 键，重排时保持同一项身份。 |
| `empty` | `React.ReactNode` | 否 | 内置空状态 | 列表没有数据时显示的内容。 |
| `ordered` | `boolean` | 否 | `false` | 使用带编号的有序列表。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
