# Progress · 进度条

省略 percent 时使用不确定进度，数值范围为 0 到 100。

## 使用示例

```tsx
import { ThemeProvider, Progress } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Progress percent={72} label="Index" />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `percent` | `number` | 否 | 进度不确定 | 百分比进度，使用 0 至 100 的数值。 |
| `label` | `string` | 否 | 进度 | 标注控件用途，供用户识别操作或数据。 |
| `showInfo` | `boolean` | 否 | `true` | 在进度条旁显示进度数值。 |
| `status` | `"success" \| "normal" \| "error"` | 否 | `'normal'` | 进度状态，影响进度条的语义提示。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
