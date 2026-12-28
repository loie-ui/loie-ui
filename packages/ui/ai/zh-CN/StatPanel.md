# StatPanel · 属性面板

按名称排列数值和单位。数字项设置正数 max 后增加进度条。

## 使用示例

```tsx
import { ThemeProvider, StatPanel } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <StatPanel
        items={[
          { label: 'Stamina', value: 80, max: 100 },
          { label: 'Speed', value: 12, unit: ' km/h' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly StatItem[]` | 是 | — | 数值和单位。数值项传正数 max 后可以展示进度。 |
| `title` | `string` | 否 | 属性 | 标题内容。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface StatItem {
  label: string
  value: number | string
  max?: number
  unit?: string
}
```

## 使用建议

- 业务状态由应用管理。插图需使用可分发的资源。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
