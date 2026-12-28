# Anchor · 页内导航

使用目标元素的 id，不带井号。offset 留出固定页头的空间。

## 使用示例

```tsx
import { ThemeProvider, Anchor } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <div>
        <Anchor
          items={[
            { id: 'trail-start', label: 'Start' },
            { id: 'trail-end', label: 'Finish' },
          ]}
        />
        <p id="trail-start">Forest gate</p>
        <p id="trail-end">Lake</p>
      </div>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly { label: string; id: string; }[]` | 是 | — | 目标区域的 ID 和标签。ID 不含开头的 #。 |
| `offset` | `number` | 否 | `12` | 判断当前段落时预留的顶部距离，单位为像素。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 当前段落 ID，省略时根据滚动位置跟踪。 |
| `defaultValue` | `string` | 否 | 第一项 ID | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: string) => void)` | 否 | — | 用户修改后返回新值。受控用法需要写回 value。 |

## 使用建议

- 保留键盘焦点与当前项标记。切换语言时保持选项标识稳定。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
