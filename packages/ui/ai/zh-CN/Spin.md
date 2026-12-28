# Spin · 加载指示

表示当前操作仍在进行。

## 使用示例

```tsx
import { ThemeProvider, Spin } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Spin label="Saving…" />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `React.ReactNode` | 否 | — | 标注控件用途，供用户识别操作或数据。 |
| `size` | `number` | 否 | `20` | 以 CSS 像素指定显示尺寸。 |

## 使用建议

- 确认提示有可读的文字，并检查键盘焦点和关闭行为。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
