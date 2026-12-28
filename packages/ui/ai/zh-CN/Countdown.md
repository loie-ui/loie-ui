# Countdown · 倒计时

目标为 Date 或毫秒时间戳，到达目标后触发一次 onFinish。

## 使用示例

```tsx
import { ThemeProvider, Countdown } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Countdown target={Date.UTC(2030, 0, 1)} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `target` | `number \| Date` | 是 | — | 截止时刻，传 Date 或 Unix 毫秒时间戳。 |
| `onFinish` | `(() => void)` | 否 | — | 倒计时到期时通知应用。 |
| `label` | `string` | 否 | 倒计时 | 标注控件用途，供用户识别操作或数据。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
