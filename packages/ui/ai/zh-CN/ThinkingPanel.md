# ThinkingPanel · 处理进度

用折叠面板展示公开进度和检索摘要，仅显示应用传入的内容。

## 使用示例

```tsx
import { ThemeProvider, ThinkingPanel } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <ThinkingPanel defaultOpen>3 documents matched.</ThinkingPanel>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `React.ReactNode` | 是 | — | 放入组件内部的内容。 |
| `title` | `React.ReactNode` | 否 | 处理记录 | 标题内容。 |
| `pending` | `boolean` | 否 | 不标记等待 | 标记处理仍在进行。 |
| `defaultOpen` | `boolean` | 否 | 初始收起 | 非受控时是否默认打开。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
