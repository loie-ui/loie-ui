# JournalEntry · 手记条目

使用 YYYY-MM-DD 或带时区的时间戳。按 UTC 日历日期和当前语言显示。

## 使用示例

```tsx
import { ThemeProvider, JournalEntry } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <JournalEntry title="Wind over the hill" date="2026-06-18" location="North ridge">
        The first windmill appeared at dawn.
      </JournalEntry>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `string` | 是 | — | 标题内容。 |
| `date` | `string \| Date` | 是 | — | 日历日期、ISO 时间字符串或 Date 对象。 |
| `children` | `React.ReactNode` | 是 | — | 放入组件内部的内容。 |
| `location` | `string` | 否 | — | 条目显示的地点名称。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

## 使用建议

- 业务状态由应用管理。插图需使用可分发的资源。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
