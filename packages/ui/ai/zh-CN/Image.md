# Image · 图片

支持延迟加载、失败回退和原生对话框预览。alt 请描述图像内容。

## 使用示例

```tsx
import { ThemeProvider, Image } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Image
        src="./art/lyre.svg"
        alt="Abstract color study"
        fallback="Abstract color study"
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `src` | `string` | 是 | — | 图片地址。加载失败时显示备用内容。 |
| `alt` | `string` | 是 | — | 图片的替代文字。纯装饰图片可传空字符串。 |
| `preview` | `boolean` | 否 | `true` | 允许点击缩略图打开大图预览。 |
| `fallback` | `React.ReactNode` | 否 | 图片不可用 | 图片无法显示时的备用内容。 |
| `loading` | `"lazy" \| "eager"` | 否 | `'lazy'` | 传给图片元素的加载策略。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。
- 将示例的相对图片路径替换为你项目中的资源。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
