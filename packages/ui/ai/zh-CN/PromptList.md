# PromptList · 建议提问

将常见提问展示为可点击选项，onSelect 返回所选 ID。

## 使用示例

```tsx
import { ThemeProvider, PromptList } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <PromptList
        items={[
          { id: 'pack', title: 'What should I pack?' },
          { id: 'train', title: 'Find a train' },
        ]}
        onSelect={(id) => console.log(id)}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly ChoiceItem[]` | 是 | — | 可快速选择的提问项。点击后按 ID 通知应用。 |
| `onSelect` | `((id: string) => void)` | 否 | — | 选择后返回该项的 ID。 |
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

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
