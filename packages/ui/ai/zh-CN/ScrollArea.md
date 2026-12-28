# ScrollArea · 滚动区域

指定高度后，上下边缘阴影提示还有内容可滚动。支持键盘聚焦和原生滚动。

## 使用示例

```tsx
import { ThemeProvider, ScrollArea } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <ScrollArea height={124} aria-label="Notes">
        {Array.from({ length: 12 }, (_, i) => (
          <p key={i}>Field note {i + 1}</p>
        ))}
      </ScrollArea>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `React.ReactNode` | 是 | — | 放入组件内部的内容。 |
| `height` | `Property.Height<string \| number>` | 否 | `240` | 可视区域高度。数字表示 CSS 像素。 |
| `onScroll` | `React.UIEventHandler<HTMLDivElement>` | 否 | — | 滚动位置变化时触发，高频操作应限制更新频率。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `size` | `ComponentSize` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type ComponentSize = 'small' | 'medium' | 'large'
```

## 使用建议

- 使用长标题和窄屏测试换行。避免依赖固定内容高度。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
