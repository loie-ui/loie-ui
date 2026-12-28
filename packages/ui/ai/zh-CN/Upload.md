# Upload · 文件选择

仅选择本地文件，由业务层上传。单个文件超过 maxSize 字节时整批不选，并说明是哪个文件和上限。accept 只影响系统的选择框，类型和内容仍要由应用和服务端核对。

## 使用示例

```tsx
import { ThemeProvider, Upload } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Upload multiple accept="image/*" maxSize={5000000} />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `required` | `boolean` | 否 | 可选填 | 要求提供有效值，表单提交前会检查。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `accept` | `string` | 否 | — | 文件选择器的类型提示。文件内容还需由应用与服务器核验。 |
| `multiple` | `boolean` | 否 | 单选 | 允许一次选多个文件，超限仍整批拒绝。 |
| `onChange` | `((files: File[]) => void)` | 否 | — | 接收本次选择。任一文件超限时清空旧选择并返回空数组。 |
| `children` | `React.ReactNode` | 否 | 选择文件 | 放入组件内部的内容。 |
| `maxSize` | `number` | 否 | 此控件不限制大小 | 单个文件上限，单位为字节。任一文件超限会拒绝本批选择。 |
| `onReject` | `((f: File) => void)` | 否 | — | 每个超限文件各调用一次，接收相应 File。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
