# ConversationList · 会话列表

按稳定的会话 ID 切换当前项，支持次要描述和禁用状态。

## 使用示例

```tsx
import { ThemeProvider, ConversationList } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <ConversationList
        defaultValue="lake"
        items={[
          { id: 'lake', title: 'Lake map' },
          { id: 'walk', title: 'Forest trail' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly ChoiceItem[]` | 是 | — | 按 ID 切换的会话及标题。 |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 受控的当前会话 ID。 |
| `defaultValue` | `string` | 否 | `''` | 非受控初值。与 value 二选一。 |
| `onChange` | `((id: string) => void)` | 否 | — | 用户修改后返回新值。受控用法需要写回 value。 |
| `label` | `string` | 否 | — | 标注控件用途，供用户识别操作或数据。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface ChoiceItem {
  id: string
  title: string
  description?: ReactNode
  icon?: ReactNode
  disabled?: boolean
}
```

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
