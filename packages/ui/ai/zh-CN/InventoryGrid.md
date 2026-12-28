# InventoryGrid · 背包

显示物品数量和星级，选择物品后展开说明。

## 使用示例

```tsx
import { ThemeProvider, InventoryGrid } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <InventoryGrid
        defaultValue="a"
        items={[
          { id: 'a', name: 'Sunstone', count: 3, rarity: 4, description: 'A warm glow.' },
          { id: 'b', name: 'Flint', count: 8, rarity: 2 },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly InventoryItem[]` | 是 | — | 物品 ID、名称、数量和预览信息。 |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 当前选中的物品 ID。 |
| `defaultValue` | `string` | 否 | `''` | 非受控初值。与 value 二选一。 |
| `onChange` | `((id: string) => void)` | 否 | — | 用户修改后返回新值。受控用法需要写回 value。 |
| `label` | `string` | 否 | — | 标注控件用途，供用户识别操作或数据。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface InventoryItem {
  id: string
  name: string
  count?: number
  icon?: ReactNode
  rarity?: Rarity
  disabled?: boolean
  description?: ReactNode
}

type Rarity = 1 | 2 | 3 | 4 | 5
```

## 使用建议

- 业务状态由应用管理。插图需使用可分发的资源。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
