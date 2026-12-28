# Collapse · 折叠面板

按标题展开内容。accordion 开启时只打开一项。

## 使用示例

```tsx
import { ThemeProvider, Collapse } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Collapse
        accordion
        defaultActiveKeys={['a']}
        items={[
          { id: 'a', label: 'Walk', children: '20 minutes' },
          { id: 'b', label: 'Cycle', children: '7 minutes' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly CollapseItem[]` | 是 | — | 面板标题和可展开的内容，通过面板 ID 控制开关。 |
| `activeKeys` | `string[]` | 否 | 由 defaultActiveKeys 初始化 | 受控的已展开面板 ID 集合。 |
| `defaultActiveKeys` | `string[]` | 否 | `[]` | 非受控模式初始展开的面板 ID。 |
| `onChange` | `((ids: string[]) => void)` | 否 | — | 接收当前展开的面板 ID 数组。 |
| `accordion` | `boolean` | 否 | 可展开多项 | 展开新面板时收起其他面板。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface CollapseItem {
  id: string
  label: ReactNode
  children: ReactNode
  disabled?: boolean
}
```

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
