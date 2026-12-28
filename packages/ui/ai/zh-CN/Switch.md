# Switch · 开关

checked 和 onChange 使用布尔值。

## 使用示例

```tsx
import { ThemeProvider, Switch } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Switch defaultChecked>Public</Switch>
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `number \| "small" \| "medium" \| "large"` | 否 | 继承当前主题配置 | 用 small、medium 或 large 覆盖当前尺寸。数字不能切换控件尺寸。 |
| `invalid` | `boolean` | 否 | 不设置错误标记 | 标记输入无效并设置 aria-invalid。校验规则由应用提供。 |
| `onChange` | `((v: boolean) => void)` | 否 | — | 返回新的布尔开关状态。 |
| `disabled` | `boolean` | 否 | — | 禁用用户操作。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `value` | `string \| number \| readonly string[]` | 否 | — | 勾选时随表单提交的值。勾选状态由 checked 控制。 |
| `defaultChecked` | `boolean` | 否 | `false` | 非受控时的初始勾选状态。 |
| `autoFocus` | `boolean` | 否 | — | 首次挂载时请求焦点。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `tabIndex` | `number` | 否 | — | 控制键盘焦点顺序。-1 允许代码聚焦并跳过 Tab 遍历。 |
| `title` | `string` | 否 | — | 原生 title 提示，不能代替可见标签。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `onFocus` | `React.FocusEventHandler<HTMLInputElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLInputElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLInputElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLInputElement>` | 否 | — | 接收 React 点击事件。 |
| `checked` | `boolean` | 否 | 由 defaultChecked 初始化 | 受控勾选状态。与 defaultChecked 二选一。 |
| `required` | `boolean` | 否 | — | 要求提供有效值，表单提交前会检查。 |

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
