# CodeBlock · 代码块

展示纯文本代码并提供复制操作，不执行代码。

## 使用示例

```tsx
import { ThemeProvider, CodeBlock } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <CodeBlock language="TypeScript" code="const stars: number = 5" />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `code` | `string` | 是 | — | 按纯文本显示和复制的代码字符串。 |
| `language` | `string` | 否 | 代码 | 代码块顶部显示的语言名称。 |
| `copyable` | `boolean` | 否 | `true` | 显示复制代码按钮。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
