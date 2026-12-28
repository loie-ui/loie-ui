# Calendar · 日历

以 YYYY-MM-DD 选择日期，方向键移动，Page Up 和 Page Down 切换月份。

## 使用示例

```tsx
import { ThemeProvider, Calendar } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Calendar defaultValue="2026-06-18" />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 受控的 YYYY-MM-DD 日历日期，不进行时区换算。 |
| `defaultValue` | `string` | 否 | `''` | 非受控初值。与 value 二选一。 |
| `onChange` | `((day: string) => void)` | 否 | — | 用户修改后返回新值。受控用法需要写回 value。 |
| `firstDayOfWeek` | `0 \| 1` | 否 | en-US 为周日，其他语言为周一 | 周起始日。0 为周日，1 为周一。 |
| `disabledDate` | `((day: string) => boolean)` | 否 | — | 传入 YYYY-MM-DD 字符串，返回 true 会禁用该日期。 |
| `label` | `string` | 否 | — | 标注控件用途，供用户识别操作或数据。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
