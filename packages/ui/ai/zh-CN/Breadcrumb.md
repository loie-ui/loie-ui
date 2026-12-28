# Breadcrumb · 面包屑

按层级传入链接或操作。最后一项标识当前页面。

## 使用示例

```tsx
import { ThemeProvider, Breadcrumb } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Breadcrumb items={[{ label: 'Archive', href: './' }, { label: 'Field notes' }]} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly { label: string; href?: string; onClick?: () => void; }[]` | 是 | — | 从上一级到当前页的路径，末项标记为当前页。 |
| `separator` | `React.ReactNode` | 否 | — | 两级面包屑之间的分隔内容。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 保留键盘焦点与当前项标记。切换语言时保持选项标识稳定。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
