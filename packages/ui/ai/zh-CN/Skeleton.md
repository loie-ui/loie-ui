# Skeleton · 骨架屏

在正文加载前预留布局空间。

## 使用示例

```tsx
import { ThemeProvider, Skeleton } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Skeleton rows={3} width={240} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `rows` | `number` | 否 | `3` | 骨架屏占位行的数量。 |
| `width` | `Property.Width<string \| number>` | 否 | `'100%'` | 内容区域宽度。数字表示 CSS 像素。 |
| `animated` | `boolean` | 否 | `true` | 启用骨架屏的加载动画。 |

## 使用建议

- 确认提示有可读的文字，并检查键盘焦点和关闭行为。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
