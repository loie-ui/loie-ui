# Popconfirm · 气泡确认

在执行操作前就地二次确认。

## 使用示例

```tsx
import { ThemeProvider, Popconfirm } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Popconfirm title="Remove bookmark?" okText="Remove">
        Remove
      </Popconfirm>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | 是 | — | 标题内容。 |
| `children` | `string \| React.ReactElement<AnchorProps, string \| React.JSXElementConstructor<any>>` | 是 | — | 触发文字或单个能接收焦点和交互事件的 React 元素。 |
| `description` | `React.ReactNode` | 否 | — | 补充标题或主消息的说明。 |
| `onConfirm` | `(() => void)` | 否 | — | 用户点击确认后调用。实际业务操作由宿主执行。 |
| `onCancel` | `(() => void)` | 否 | — | 用户取消操作时调用。 |
| `okText` | `React.ReactNode` | 否 | 确定 | 确认操作的按钮文案。 |
| `cancelText` | `React.ReactNode` | 否 | 取消 | 取消操作的按钮文案。 |
| `open` | `boolean` | 否 | 由 defaultOpen 初始化 | 受控开关。用 onOpenChange 接收打开或关闭请求。 |
| `defaultOpen` | `boolean` | 否 | `false` | 非受控时是否默认打开。 |
| `onOpenChange` | `((open: boolean) => void)` | 否 | — | 请求显示或隐藏时返回目标状态。传了 open 时需由父级更新。 |
| `placement` | `"left" \| "right" \| "top" \| "bottom"` | 否 | `'top'` | 浮层相对触发控件的首选位置。 |

## 使用建议

- 确认提示有可读的文字，并检查键盘焦点和关闭行为。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
