# Input · 输入框

支持原生输入属性、ref 和 change 事件。

## 使用示例

```tsx
import { ThemeProvider, Input } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Input aria-label="Title" placeholder="Title" />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `number \| "small" \| "medium" \| "large"` | 否 | 继承当前主题配置 | 字符串覆盖控件尺寸。数字传给输入框的原生 size，只对支持字符宽度的类型有效。 |
| `invalid` | `boolean` | 否 | 不设置错误标记 | 标记输入无效并设置 aria-invalid。校验规则由应用提供。 |
| `disabled` | `boolean` | 否 | — | 禁用用户操作。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `type` | `React.HTMLInputTypeAttribute` | 否 | — | 原生输入类型，影响键盘、取值和浏览器校验。 |
| `value` | `string \| number \| readonly string[]` | 否 | 由 defaultValue 初始化 | 受控值。将 onChange 的新值写回状态。 |
| `defaultChecked` | `boolean` | 否 | — | 非受控时的初始勾选状态。 |
| `defaultValue` | `string \| number \| readonly string[]` | 否 | — | 非受控初值。与 value 二选一。 |
| `autoFocus` | `boolean` | 否 | — | 首次挂载时请求焦点。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `tabIndex` | `number` | 否 | — | 控制键盘焦点顺序。-1 允许代码聚焦并跳过 Tab 遍历。 |
| `title` | `string` | 否 | — | 原生 title 提示，不能代替可见标签。 |
| `inputMode` | `"text" \| "none" \| "search" \| "tel" \| "url" \| "email" \| "numeric" \| "decimal"` | 否 | — | 提示移动设备显示哪种键盘，输入格式仍须校验。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |
| `onFocus` | `React.FocusEventHandler<HTMLInputElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLInputElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onChange` | `React.ChangeEventHandler<HTMLInputElement, HTMLInputElement>` | 否 | — | 原生字段的 React 事件。从 event.currentTarget.value 读取文本。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLInputElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLInputElement>` | 否 | — | 接收 React 点击事件。 |
| `autoComplete` | `React.HTMLInputAutoCompleteAttribute` | 否 | — | 给浏览器的自动填充提示，具体行为取决于浏览器。 |
| `checked` | `boolean` | 否 | 由 defaultChecked 初始化 | 受控勾选状态。与 defaultChecked 二选一。 |
| `max` | `string \| number` | 否 | — | 允许的最大值，格式与输入类型一致。 |
| `maxLength` | `number` | 否 | — | 用户输入的最长长度，按 UTF-16 码元计。 |
| `min` | `string \| number` | 否 | — | 允许的最小值，格式与输入类型一致。 |
| `minLength` | `number` | 否 | — | 用户输入的最短长度，按 UTF-16 码元计。 |
| `multiple` | `boolean` | 否 | — | 仅在对应的原生输入类型支持时允许多值。 |
| `pattern` | `string` | 否 | — | 供支持此属性的输入类型进行整值校验的正则表达式。 |
| `placeholder` | `string` | 否 | — | 未输入或未选择时的提示文字，仍需为控件提供标签。 |
| `readOnly` | `boolean` | 否 | — | 允许读取和提交当前值，禁止用户修改。 |
| `required` | `boolean` | 否 | — | 要求提供有效值，表单提交前会检查。 |
| `step` | `string \| number` | 否 | — | 数字、日期或时间的有效步长，单位取决于输入类型。 |
| `ref` | `React.Ref<HTMLInputElement>` | 否 | — | 获取底层元素，用于聚焦、测量或表单操作。 |

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
