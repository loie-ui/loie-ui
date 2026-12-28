# BackTop · 回到顶部

滚动超过 threshold 像素后显示。默认滚动窗口，可通过 target 传入容器的 ref。

## 使用示例

```tsx
import { ThemeProvider, BackTop } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <BackTop threshold={0} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `threshold` | `number` | 否 | `320` | 滚过多少像素后显示按钮。传 0 可常驻显示。 |
| `target` | `React.RefObject<HTMLElement \| null>` | 否 | 当前窗口 | 目标滚动容器的 ref。省略时滚动当前窗口。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 保留键盘焦点与当前项标记。切换语言时保持选项标识稳定。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
