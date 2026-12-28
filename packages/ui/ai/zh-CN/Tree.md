# Tree · 树形控件

使用方向键移动或展开，按空格或 Enter 选择。每个节点需要唯一 ID。

## 使用示例

```tsx
import { ThemeProvider, Tree } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Tree
        defaultExpanded={['a']}
        items={[
          {
            id: 'a',
            label: 'Travel notes',
            children: [
              { id: 'b', label: 'North ridge' },
              { id: 'c', label: 'East gate' },
            ],
          },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly TreeNode[]` | 是 | — | 树形节点。用唯一 ID 区分各层中同名的节点。 |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 当前节点 ID，展开状态由 expanded 单独维护。 |
| `defaultValue` | `string` | 否 | `''` | 非受控初值。与 value 二选一。 |
| `onChange` | `((id: string) => void)` | 否 | — | 用户修改后返回新值。受控用法需要写回 value。 |
| `expanded` | `string[]` | 否 | 由 defaultExpanded 初始化 | 受控的展开节点 ID 集合。 |
| `defaultExpanded` | `string[]` | 否 | `[]` | 非受控模式初始展开的节点 ID。 |
| `onExpand` | `((ids: string[]) => void)` | 否 | — | 展开或折叠节点后返回新的展开 ID 集合。 |
| `label` | `string` | 否 | 目录 | 标注控件用途，供用户识别操作或数据。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface TreeNode {
  id: string
  label: string
  icon?: ReactNode
  children?: readonly TreeNode[]
  disabled?: boolean
}
```

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
