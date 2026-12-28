# FluidCursor · 流光指针

在根 ThemeProvider 内放置一次。鼠标状态随控件和就近主题切换，减少动态效果时停用拖尾。

## 使用示例

```tsx
import { ThemeProvider, FluidCursor } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <div>
        <FluidCursor />
        <span data-au-cursor="help">Hover for help</span>
      </div>
    </ThemeProvider>
  )
}
```

## 属性

此组件无需传入属性。

## 使用建议

- 用有意义的文字标识操作。图标和色彩只能作为辅助线索。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
