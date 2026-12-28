# DateRangePicker · 日期区间

首尾互相限定，按起止顺序传入两个日期。

## 使用示例

```tsx
import { ThemeProvider, DateRangePicker } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <DateRangePicker defaultValue={['2026-06-12', '2026-06-18']} />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `[string, string]` | 否 | 由 defaultValue 初始化 | 起止日期组成的二元组，每项使用 YYYY-MM-DD 或空字符串。 |
| `defaultValue` | `[string, string]` | 否 | `['', '']` | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: [string, string]) => void)` | 否 | — | 接收更新后的完整起止日期。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `required` | `boolean` | 否 | 可选填 | 要求提供有效值，表单提交前会检查。 |
| `name` | `string \| readonly [string, string]` | 否 | — | 可传两个字段名，也可共用一个名称并用 FormData.getAll 读取。 |
| `min` | `string` | 否 | — | 允许的最小值，格式与输入类型一致。 |
| `max` | `string` | 否 | — | 允许的最大值，格式与输入类型一致。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
