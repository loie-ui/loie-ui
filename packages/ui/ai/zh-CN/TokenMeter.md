# TokenMeter · 上下文用量

展示应用传入的用量与上限，超出上限时保留实际读数并给出提示。

## 使用示例

```tsx
import { ThemeProvider, TokenMeter } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <TokenMeter used={12160} limit={32000} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `used` | `number` | 是 | — | 当前上下文已使用的令牌数。 |
| `limit` | `number` | 是 | — | 上下文令牌预算，和 used 一起计算使用比例。 |
| `label` | `string` | 否 | — | 标注控件用途，供用户识别操作或数据。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
