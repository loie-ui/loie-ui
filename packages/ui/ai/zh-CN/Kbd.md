# Kbd · 快捷键

以键帽展示快捷键，按键监听由应用注册。

## 使用示例

```tsx
import { ThemeProvider, Kbd } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Kbd keys={['Ctrl', 'K']} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `keys` | `string[]` | 是 | — | 按显示顺序列出快捷键。实际按键绑定由应用处理。 |

## 使用建议

- 用有意义的文字标识操作。图标和色彩只能作为辅助线索。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
