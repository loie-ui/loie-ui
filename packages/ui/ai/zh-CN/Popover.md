# Popover · 气泡卡片

在触发器附近展开补充信息。

## 使用示例

```tsx
import { ThemeProvider, Popover } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Popover title="North camp" content="Open from May to October.">
        Camp hours
      </Popover>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `content` | `React.ReactNode` | 是 | — | 浮层中显示的正文。 |
| `children` | `string \| React.ReactElement<AnchorProps, string \| React.JSXElementConstructor<any>>` | 是 | — | 触发文字或单个能接收焦点和交互事件的 React 元素。 |
| `title` | `React.ReactNode` | 否 | 详情 | 标题内容。 |
| `open` | `boolean` | 否 | 由 defaultOpen 初始化 | 受控开关。用 onOpenChange 接收打开或关闭请求。 |
| `defaultOpen` | `boolean` | 否 | `false` | 非受控时是否默认打开。 |
| `onOpenChange` | `((open: boolean) => void)` | 否 | — | 请求显示或隐藏时返回目标状态。传了 open 时需由父级更新。 |
| `placement` | `"left" \| "right" \| "top" \| "bottom"` | 否 | `'top'` | 浮层相对触发控件的首选位置。 |

## 使用建议

- 确认提示有可读的文字，并检查键盘焦点和关闭行为。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
