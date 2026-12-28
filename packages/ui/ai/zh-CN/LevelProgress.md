# LevelProgress · 等级进度

显示等级及当前阶段累计值，进度条以 max 为上限。

## 使用示例

```tsx
import { ThemeProvider, LevelProgress } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <LevelProgress level={12} value={1200} max={1600} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `level` | `number` | 是 | — | 当前等级编号。 |
| `value` | `number` | 是 | — | 当前等级已经累计的数值。 |
| `max` | `number` | 是 | — | 升级所需的总量。 |
| `label` | `string` | 否 | — | 标注控件用途，供用户识别操作或数据。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

## 使用建议

- 业务状态由应用管理。插图需使用可分发的资源。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
