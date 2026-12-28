# Badge · 徽标

用计数或圆点标记子元素的更新，可单独展示。

## 使用示例

```tsx
import { ThemeProvider, Badge, Avatar } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Badge count={108}>
        <Avatar name="Robin Lake" />
      </Badge>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `count` | `number` | 否 | `0` | 要显示的消息数或记录数。 |
| `overflowCount` | `number` | 否 | `99` | 超过此值后使用上限和加号显示。 |
| `showZero` | `boolean` | 否 | `false` | 数量为零时也显示角标。 |
| `dot` | `boolean` | 否 | `false` | 仅显示提示圆点，隐藏具体数字。 |
| `label` | `string` | 否 | 数量或“有更新” | 标注控件用途，供用户识别操作或数据。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
