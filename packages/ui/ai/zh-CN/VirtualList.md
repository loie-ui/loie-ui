# VirtualList · 虚拟列表

固定行高，按视口和缓冲区渲染。传稳定键并保持行内无交互控件。方向键、翻页键、Home 和 End 定位，回车触发 onActivate。

## 使用示例

```tsx
import { ThemeProvider, VirtualList } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <VirtualList
        height={176}
        rowHeight={44}
        items={Array.from({ length: 10000 }, (_, i) => i + 1)}
        itemKey={(id) => id}
        renderItem={(id) => <span>Record {id}</span>}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | 是 | — | 完整数据列表，仅渲染视口及预留范围内的行。 |
| `itemKey` | `(item: T, index: number) => React.Key` | 是 | — | 按记录返回唯一且稳定的 React 键，重排时保持同一项身份。 |
| `renderItem` | `(item: T, index: number) => React.ReactNode` | 是 | — | 按数据项和索引渲染固定高度的非交互行。点击或键盘操作用 onActivate。 |
| `rowHeight` | `number` | 否 | `44` | 固定行高，单位为像素。虚拟滚动要求实际行高一致。 |
| `height` | `number` | 否 | `264` | 可视区域高度。数字表示 CSS 像素。 |
| `overscan` | `number` | 否 | `4` | 可见范围外额外渲染的行数，增大会同时挂载更多节点。 |
| `onActivate` | `((item: T, index: number) => void)` | 否 | — | 点击行或按回车时接收激活项及其索引。 |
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

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
