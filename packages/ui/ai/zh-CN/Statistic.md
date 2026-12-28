# Statistic · 统计数值

按当前语言格式化数字，支持货币和百分比。

## 使用示例

```tsx
import { ThemeProvider, Statistic } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Statistic
        title="Total"
        value={4380.5}
        formatOptions={{ style: 'currency', currency: 'EUR' }}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | 是 | — | 标题内容。 |
| `value` | `string \| number` | 是 | — | 要展示的原始数值，数值格式由 formatOptions 决定。 |
| `formatOptions` | `Intl.NumberFormatOptions` | 否 | — | 传给 Intl.NumberFormat 的数值格式，按当前 locale 显示。 |
| `prefix` | `React.ReactNode` | 否 | — | 放在数值前的符号或内容。 |
| `suffix` | `React.ReactNode` | 否 | — | 放在数值后的单位或内容。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
