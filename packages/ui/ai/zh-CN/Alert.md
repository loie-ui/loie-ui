# Alert · 提示条

让提示信息留在当前内容附近。

## 使用示例

```tsx
import { ThemeProvider, Alert } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Alert type="success" message="All changes saved" closable />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `message` | `React.ReactNode` | 是 | — | 提示的主要内容。 |
| `description` | `React.ReactNode` | 否 | — | 补充标题或主消息的说明。 |
| `type` | `FeedbackStatus` | 否 | `'info'` | 提示类型，决定图标和配色。 |
| `onClose` | `(() => void)` | 否 | — | 用户请求关闭时通知宿主。 |
| `closable` | `boolean` | 否 | `false` | 是否提供手动关闭入口。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type FeedbackStatus = 'info' | 'success' | 'warning' | 'error'
```

## 使用建议

- 确认提示有可读的文字，并检查键盘焦点和关闭行为。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
