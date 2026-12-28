# Citation · 来源引用

提供编号和标题。添加 children 显示可展开的原文摘要，href 可指向来源。

## 使用示例

```tsx
import { ThemeProvider, Citation } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Citation index={1} title="Travel notes" defaultOpen>
        West gate, 09:00–18:00.
      </Citation>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `index` | `number` | 是 | — | 展示在来源标题前的引用编号，使用传入值。 |
| `title` | `string` | 是 | — | 标题内容。 |
| `href` | `string` | 否 | — | 来源地址。有效链接将在新标签页中打开。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `defaultOpen` | `boolean` | 否 | 初始收起 | 非受控时是否默认打开。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
