# CollectibleCard · 收藏卡

展示一件藏品的图片、说明与星级。使用 onBookmark 持久化收藏状态。

## 使用示例

```tsx
import { ThemeProvider, CollectibleCard } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <CollectibleCard
        title="First light"
        rarity={5}
        description="A memento from the east ridge."
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `string` | 是 | — | 标题内容。 |
| `description` | `React.ReactNode` | 否 | — | 补充标题或主消息的说明。 |
| `image` | `string` | 否 | — | 藏品封面地址。 |
| `imageAlt` | `string` | 否 | `''` | 封面的替代文字。 |
| `rarity` | `Rarity` | 否 | — | 藏品稀有度级别。 |
| `bookmarked` | `boolean` | 否 | 由 defaultBookmarked 初始化 | 受控收藏状态。 |
| `defaultBookmarked` | `boolean` | 否 | `false` | 未传 bookmarked 时的初始收藏状态。 |
| `onBookmark` | `((bookmarked: boolean) => void)` | 否 | — | 收藏或取消收藏时接收新状态。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type Rarity = 1 | 2 | 3 | 4 | 5
```

## 使用建议

- 业务状态由应用管理。插图需使用可分发的资源。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
