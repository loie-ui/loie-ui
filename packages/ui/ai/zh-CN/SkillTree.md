# SkillTree · 技能树

用 requires 指定前置技能 ID 列表，先解除依赖项才能取消前置项。

## 使用示例

```tsx
import { ThemeProvider, SkillTree } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <SkillTree
        items={[
          { id: 'read', title: 'Read maps' },
          { id: 'chart', title: 'Chart routes', requires: ['read'] },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly SkillItem[]` | 是 | — | 技能节点及前置依赖。每项 ID 应稳定且唯一。 |
| `value` | `string[]` | 否 | 由 defaultValue 初始化 | 当前选中的 ID 数组，交由父级维护。 |
| `defaultValue` | `string[]` | 否 | `[]` | 非受控初值。与 value 二选一。 |
| `onChange` | `((ids: string[]) => void)` | 否 | — | 接收下一组已选 ID。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface SkillItem extends ChoiceItem {
  /** IDs of prerequisites. Omitted prerequisites make this a root skill. */
  requires?: readonly string[]
}

interface ChoiceItem {
  id: string
  title: string
  description?: ReactNode
  icon?: ReactNode
  disabled?: boolean
}
```

## 使用建议

- 业务状态由应用管理。插图需使用可分发的资源。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
