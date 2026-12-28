# TagsInput · 标签输入

回车确认标签，支持中英文逗号和换行分隔的粘贴。表单对每个已确认的标签提交一次同名字段。

## 使用示例

```tsx
import { ThemeProvider, TagsInput } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <TagsInput name="topics" defaultValue={['Design', 'Research']} />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `readonly string[]` | 否 | 由 defaultValue 初始化 | 受控的选中值数组。取消单项时保留其余选中项。 |
| `defaultValue` | `readonly string[]` | 否 | `[]` | 非受控初值。与 value 二选一。 |
| `onChange` | `((tags: string[]) => void)` | 否 | — | 返回编辑后的完整标签数组。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `placeholder` | `string` | 否 | 输入后按回车 | 未输入或未选择时的提示文字，仍需为控件提供标签。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `required` | `boolean` | 否 | 可选填 | 要求提供有效值，表单提交前会检查。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `size` | `ComponentSize` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type ComponentSize = 'small' | 'medium' | 'large'
```

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
