# OtpInput · 验证码

支持粘贴，过滤非数字，达到指定长度后调用 onComplete。

## 使用示例

```tsx
import { ThemeProvider, OtpInput } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <OtpInput length={6} placeholder="000000" />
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
| `value` | `string` | 否 | 由 defaultValue 初始化 | 受控的输入文本。使用 onChange 写回最新内容。 |
| `defaultValue` | `string` | 否 | `''` | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: string) => void)` | 否 | — | 输入变化时接收完整字符串。 |
| `length` | `number` | 否 | `6` | 验证码期望的字符数。 |
| `onComplete` | `((code: string) => void)` | 否 | — | 输入达到指定长度且内容发生变化时接收完整验证码。 |
| `disabled` | `boolean` | 否 | — | 禁用用户操作。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `autoFocus` | `boolean` | 否 | — | 首次挂载时请求焦点。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `tabIndex` | `number` | 否 | — | 控制键盘焦点顺序。-1 允许代码聚焦并跳过 Tab 遍历。 |
| `title` | `string` | 否 | — | 原生 title 提示，不能代替可见标签。 |
| `inputMode` | `"text" \| "none" \| "search" \| "tel" \| "url" \| "email" \| "numeric" \| "decimal"` | 否 | `'numeric'` | 提示移动设备显示哪种键盘，输入格式仍须校验。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |
| `onFocus` | `React.FocusEventHandler<HTMLInputElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLInputElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLInputElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLInputElement>` | 否 | — | 接收 React 点击事件。 |
| `autoComplete` | `React.HTMLInputAutoCompleteAttribute` | 否 | `'one-time-code'` | 给浏览器的自动填充提示，具体行为取决于浏览器。 |
| `maxLength` | `number` | 否 | — | 用户输入的最长长度，按 UTF-16 码元计。 |
| `minLength` | `number` | 否 | — | 用户输入的最短长度，按 UTF-16 码元计。 |
| `pattern` | `string` | 否 | 由 length 决定数字位数 | 控件根据 length 生成纯数字校验规则，会覆盖传入的 pattern。 |
| `placeholder` | `string` | 否 | — | 未输入或未选择时的提示文字，仍需为控件提供标签。 |
| `readOnly` | `boolean` | 否 | — | 允许读取和提交当前值，禁止用户修改。 |
| `required` | `boolean` | 否 | — | 要求提供有效值，表单提交前会检查。 |

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
