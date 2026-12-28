# CopyButton · 复制按钮

通过剪贴板复制文本，失败时可通过 onError 处理。

## 使用示例

```tsx
import { ThemeProvider, CopyButton } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <CopyButton text="Loie UI" />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `text` | `string` | 是 | — | 复制到剪贴板的纯文本。 |
| `variant` | `"danger" \| "primary" \| "outline" \| "ghost" \| "solid" \| "soft" \| "dashed" \| "text" \| "link"` | 否 | `'outline'` | 按钮外观，solid 与 primary 均使用实心填充。 |
| `tone` | `"default" \| "success" \| "warning" \| "danger" \| "info"` | 否 | variant 为 danger 时取 danger，否则 default | 按钮语义色，可与 variant 组合表示成功、警告、危险或信息。 |
| `size` | `"small" \| "medium" \| "large"` | 否 | `'small'` | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `loading` | `boolean` | 否 | 不显示加载状态 | 显示加载图标并禁止点击，按钮文案仍保留。 |
| `icon` | `React.ReactNode` | 否 | 复制或成功图标 | 放在内容前的图标节点。 |
| `block` | `boolean` | 否 | 按内容宽度 | 让按钮占满容器的可用宽度。 |
| `onCopy` | `(() => void)` | 否 | — | 文本成功写入剪贴板后触发。 |
| `onError` | `((error: unknown) => void)` | 否 | — | 复制失败时接收原始异常，适合提供手动复制入口。 |
| `disabled` | `boolean` | 否 | — | 禁用用户操作。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `type` | `"submit" \| "reset" \| "button"` | 否 | `'button'` | 原生按钮行为。表单提交需显式设置 submit。 |
| `value` | `string \| number \| readonly string[]` | 否 | — | 表单提交按钮的值。和 name 一起使用。 |
| `autoFocus` | `boolean` | 否 | — | 首次挂载时请求焦点。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `tabIndex` | `number` | 否 | — | 控制键盘焦点顺序。-1 允许代码聚焦并跳过 Tab 遍历。 |
| `title` | `string` | 否 | — | 原生 title 提示，不能代替可见标签。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-expanded` | `boolean \| "true" \| "false"` | 否 | — | 向辅助技术说明关联区域是否展开。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |
| `aria-pressed` | `boolean \| "true" \| "false" \| "mixed"` | 否 | — | 向辅助技术说明按钮是否按下，mixed 表示混合状态。 |
| `children` | `React.ReactNode` | 否 | 复制 | 未复制时的按钮内容，复制后短暂显示操作结果。 |
| `onFocus` | `React.FocusEventHandler<HTMLButtonElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLButtonElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLButtonElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLButtonElement>` | 否 | — | 接收 React 点击事件。 |

## 使用建议

- 用有意义的文字标识操作。图标和色彩只能作为辅助线索。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
