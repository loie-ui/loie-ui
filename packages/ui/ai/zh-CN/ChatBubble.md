# ChatBubble · 消息气泡

区分用户和助手消息。通过 streaming 标识尚未完成的回复，footer 用于反馈或引用。

## 使用示例

```tsx
import { ThemeProvider, ChatBubble } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <ChatBubble role="assistant" name="Sol">
        The archive opens at nine.
      </ChatBubble>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `React.ReactNode` | 是 | — | 放入组件内部的内容。 |
| `role` | `"assistant" \| "user"` | 否 | `'assistant'` | 消息在对话中的身份，影响布局和样式。 |
| `name` | `React.ReactNode` | 否 | 根据 role 显示“助手”或“我” | 消息作者的显示名。 |
| `avatar` | `React.ReactNode` | 否 | 助手显示徽章，传 null 可隐藏 | 消息旁展示的头像节点。 |
| `footer` | `React.ReactNode` | 否 | — | 正文下方的操作或说明区域。 |
| `streaming` | `boolean` | 否 | 不显示生成光标 | 标记消息仍在生成。增量正文由宿主传入。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
