# Avatar · 头像

头像加载失败后显示自定义内容或姓名首字。

## 使用示例

```tsx
import { ThemeProvider, Avatar } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Avatar name="Robin Lake" size={56} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `src` | `string` | 否 | — | 图片地址。加载失败时显示备用内容。 |
| `name` | `string` | 否 | — | 显示名称，缺少图片时用于生成首字母。 |
| `size` | `number` | 否 | `40` | 以 CSS 像素指定显示尺寸。 |
| `shape` | `"circle" \| "square"` | 否 | `'circle'` | 头像轮廓。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
