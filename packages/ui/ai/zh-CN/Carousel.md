# Carousel · 轮播

使用前后按钮循环浏览。index 从 0 开始，由用户控制翻页。

## 使用示例

```tsx
import { ThemeProvider, Carousel } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Carousel items={['Sunrise', 'Noon', 'Dusk']} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly React.ReactNode[]` | 是 | — | 按展示顺序排列的轮播页。 |
| `index` | `number` | 否 | 由 defaultIndex 初始化 | 受控的当前页索引，从 0 开始。 |
| `defaultIndex` | `number` | 否 | `0` | 非受控轮播初始显示的索引，从 0 开始。 |
| `onChange` | `((index: number) => void)` | 否 | — | 接收新的轮播页索引，从 0 开始。 |
| `label` | `string` | 否 | 轮播 | 标注控件用途，供用户识别操作或数据。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
