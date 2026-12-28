# Pagination · 分页

total 为记录总数，pageSize 为每页条数。页码从 1 开始。

## 使用示例

```tsx
import { ThemeProvider, Pagination } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Pagination total={72} pageSize={12} defaultValue={2} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `total` | `number` | 是 | — | 记录总数，和 pageSize 一起决定页数。页码从 1 开始。 |
| `pageSize` | `number` | 否 | `10` | 每页包含的记录数。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `value` | `number` | 否 | 由 defaultValue 初始化 | 受控页码，从 1 开始。 |
| `defaultValue` | `number` | 否 | `1` | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: number) => void)` | 否 | — | 接收用户请求的页码，从 1 开始。 |

## 使用建议

- 保留键盘焦点与当前项标记。切换语言时保持选项标识稳定。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
