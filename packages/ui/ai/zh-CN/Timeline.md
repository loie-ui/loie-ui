# Timeline · 时间线

用图标和时间标签标记事件，可倒序显示。

## 使用示例

```tsx
import { ThemeProvider, Timeline } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Timeline
        items={[
          { label: '08:00', children: 'Start' },
          { label: '10:30', children: 'Summit' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly TimelineItem[]` | 是 | — | 按事件顺序排列的时间线内容。 |
| `reverse` | `boolean` | 否 | 按原顺序 | 以相反的顺序展示时间线。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface TimelineItem {
  id?: string
  label?: ReactNode
  children: ReactNode
  icon?: ReactNode
}
```

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
