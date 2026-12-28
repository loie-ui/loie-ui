# Rate · 评分

以单选组选择星级，默认五级。

## 使用示例

```tsx
import { ThemeProvider, Rate } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Rate defaultValue={4} />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `number` | 否 | 由 defaultValue 初始化 | 受控评分，0 表示尚未评分。 |
| `defaultValue` | `number` | 否 | `0` | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: number) => void)` | 否 | — | 用户修改后返回新值。受控用法需要写回 value。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `name` | `string` | 否 | 组件生成唯一组名 | 提交表单时使用的字段名。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `required` | `boolean` | 否 | 可选填 | 要求提供有效值，表单提交前会检查。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `max` | `number` | 否 | `5` | 最高评分，显示 1 到 50 个选项。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
