# Transfer · 穿梭框

移动已选项，value 表示右侧的值。

## 使用示例

```tsx
import { ThemeProvider, Transfer } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Transfer
        options={[
          { label: 'Meadow', value: 'a' },
          { label: 'Forest', value: 'b' },
          { label: 'Coast', value: 'c' },
        ]}
        defaultValue={['b']}
      />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `options` | `readonly Option[]` | 是 | — | 可选项及其显示文案。使用稳定的 value 标识每项。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `required` | `boolean` | 否 | 可选填 | 要求提供有效值，表单提交前会检查。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `value` | `string[]` | 否 | 由 defaultValue 初始化 | 右侧已选列表的值，按数组受控。 |
| `defaultValue` | `string[]` | 否 | `[]` | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: string[]) => void)` | 否 | — | 返回选中值数组。提供 name 时每项分别写入表单。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type Option = { label: string; value: string; disabled?: boolean }
```

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
