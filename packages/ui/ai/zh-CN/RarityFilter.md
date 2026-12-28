# RarityFilter · 星级筛选

星级为 1 至 5，选择全部时值为 0。可通过方向键切换。

## 使用示例

```tsx
import { ThemeProvider, RarityFilter } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <RarityFilter defaultValue={3} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `0 \| Rarity` | 否 | 由 defaultValue 初始化 | 当前稀有度等级。0 表示显示全部。 |
| `defaultValue` | `0 \| Rarity` | 否 | `0` | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: 0 \| Rarity) => void)` | 否 | — | 用户修改后返回新值。受控用法需要写回 value。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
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
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
