# DialogueBox · 剧情对话

展示说话人、对白和分支选项。通过 onSelect 驱动下一段剧情。

## 使用示例

```tsx
import { ThemeProvider, DialogueBox } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <DialogueBox
        speaker="Guide"
        options={[
          { id: 'walk', title: 'Take the trail' },
          { id: 'wait', title: 'Wait until dawn' },
        ]}
        onSelect={(id) => console.log(id)}
      >
        Shall we go?
      </DialogueBox>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `speaker` | `string` | 是 | — | 说话者名称。 |
| `children` | `React.ReactNode` | 是 | — | 放入组件内部的内容。 |
| `options` | `readonly ChoiceItem[]` | 否 | `[]` | 可选的回复列表。点击后传回 ID。 |
| `onSelect` | `((id: string) => void)` | 否 | — | 选择后返回该项的 ID。 |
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

- 业务状态由应用管理。插图需使用可分发的资源。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
