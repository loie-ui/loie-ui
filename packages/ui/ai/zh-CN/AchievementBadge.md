# AchievementBadge · 成就徽章

以徽章和文字同时区分未解锁与已解锁状态。

## 使用示例

```tsx
import { ThemeProvider, AchievementBadge } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <AchievementBadge title="Wayfinder" description="Visit all five gates." unlocked />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `string` | 是 | — | 标题内容。 |
| `description` | `React.ReactNode` | 否 | — | 补充标题或主消息的说明。 |
| `unlocked` | `boolean` | 否 | `false` | 是否显示为已解锁。 |
| `icon` | `React.ReactNode` | 否 | — | 放在内容前的图标节点。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

## 使用建议

- 业务状态由应用管理。插图需使用可分发的资源。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
