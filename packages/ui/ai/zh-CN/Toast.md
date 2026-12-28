# Toast · 轻提示

短暂显示操作结果。空间不足时排队，显示后才计时。悬停或聚焦时暂停，离开后重新计时。父组件重绘时，相同文字不会延长显示时间。要再次提示相同内容，可以换一个 key。提示跟随同一文档内最上层的弹窗，保留原有主题。

## 使用示例

```tsx
import { ThemeProvider, Toast } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Toast trigger="Show toast" type="success" message="Copied to clipboard" />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `message` | `React.ReactNode` | 是 | — | 提示的主要内容。 |
| `duration` | `number` | 否 | `3000` | 显示时长，单位为毫秒。0 表示常驻。排队时不计时，悬停或聚焦结束后重新计满。 |
| `trigger` | `string` | 否 | — | 用于打开面板的按钮内容。 |
| `description` | `React.ReactNode` | 否 | — | 补充标题或主消息的说明。 |
| `type` | `FeedbackStatus` | 否 | `'info'` | 轻提示的语义状态。 |
| `onClose` | `(() => void)` | 否 | — | 手动关闭或计时结束时调用。 |
| `closable` | `boolean` | 否 | `true` | 是否提供手动关闭入口。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `open` | `boolean` | 否 | 由 defaultOpen 初始化 | 受控开关。用 onOpenChange 接收打开或关闭请求。 |
| `defaultOpen` | `boolean` | 否 | 有触发按钮时关闭，否则显示 | 非受控时是否默认打开。 |
| `onOpenChange` | `((open: boolean) => void)` | 否 | — | 请求显示或隐藏时返回目标状态。传了 open 时需由父级更新。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type FeedbackStatus = 'info' | 'success' | 'warning' | 'error'
```

## 使用建议

- 确认提示有可读的文字，并检查键盘焦点和关闭行为。
- 需要按键更新或关闭通知时，参阅 [useNotification](./useNotification.md)。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
