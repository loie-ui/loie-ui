# IconButton · 图标按钮

必须提供可读的操作名称。

## 使用示例

```tsx
import { ThemeProvider, IconButton } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <IconButton name="edit" label="Edit" />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | `IconName` | 是 | — | 要显示的图标名。 |
| `label` | `string` | 是 | — | 按钮的无障碍操作名称，例如“删除附件”。 |
| `variant` | `"danger" \| "primary" \| "outline" \| "ghost" \| "solid" \| "soft" \| "dashed" \| "text" \| "link"` | 否 | `'ghost'` | 按钮外观，solid 与 primary 均使用实心填充。 |
| `tone` | `"default" \| "success" \| "warning" \| "danger" \| "info"` | 否 | variant 为 danger 时取 danger，否则 default | 按钮语义色，可与 variant 组合表示成功、警告、危险或信息。 |
| `size` | `"small" \| "medium" \| "large"` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `loading` | `boolean` | 否 | 不显示加载状态 | 显示加载图标并禁止点击，按钮文案仍保留。 |
| `block` | `boolean` | 否 | 按内容宽度 | 让按钮占满容器的可用宽度。 |
| `disabled` | `boolean` | 否 | — | 禁用用户操作。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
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
| `onFocus` | `React.FocusEventHandler<HTMLButtonElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLButtonElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLButtonElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLButtonElement>` | 否 | — | 接收 React 点击事件。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type IconName = "plus" | "minus" | "close" | "check" | "search" | "left" | "right" | "down" | "up" | "menu" | "grid" | "list" | "globe" | "moon" | "sun" | "system" | "copy" | "edit" | "trash" | "star" | "send" | "stop" | "eye" | "book" | "heart" | "download" | "upload" | "spark" | "info" | "calendar" | "folder" | "code" | "filter" | "more" | "arrow" | "link" | "robot" | "agent" | "agents" | "model" | "brain" | "reasoning" | "training" | "inference" | "token" | "context" | "prompt" | "assistant" | "wand" | "chip" | "neural" | "rag" | "vector" | "embedding" | "memory" | "knowledge" | "plugin" | "mcp" | "tools" | "workflow" | "pipeline" | "web-search" | "function-call" | "fine-tune" | "temperature" | "streaming" | "stop-generation" | "regenerate" | "thinking" | "chat" | "new-chat" | "conversations" | "quote" | "citation" | "thumb-up" | "thumb-down" | "cost" | "safety" | "code-block" | "translate" | "image-generation" | "speech-to-text" | "text-to-speech" | "multi-modal" | "image" | "camera" | "video" | "microphone" | "mic-off" | "waveform" | "speaker" | "mute" | "play" | "pause" | "record" | "scan" | "crop" | "palette" | "database" | "server" | "cloud" | "table" | "dashboard" | "chart-bar" | "chart-line" | "chart-pie" | "network" | "layers" | "terminal" | "api" | "branch" | "key" | "monitor" | "wallet" | "attachment" | "share" | "save" | "undo" | "redo" | "pin" | "refresh" | "settings" | "lock" | "unlock" | "eye-off" | "sort" | "expand" | "shrink" | "zoom-in" | "zoom-out" | "home" | "back" | "external-link" | "history" | "sidebar" | "compass" | "map" | "location" | "bookmark" | "user" | "users" | "bell" | "clock" | "mail" | "alert" | "help" | "leaf" | "lightning" | "trophy" | "flag" | "gift" | "tag" | "file"
```

## 使用建议

- 用有意义的文字标识操作。图标和色彩只能作为辅助线索。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
