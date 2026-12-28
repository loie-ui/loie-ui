# ToolCall · 工具调用

显示工具名称、状态和结果。仅在失败且提供 onRetry 时展示重试按钮。

## 使用示例

```tsx
import { ThemeProvider, ToolCall } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <ToolCall name="search.notes" status="success" defaultOpen>
        5 results
      </ToolCall>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | `string` | 是 | — | 给用户看的工具名称。 |
| `status` | `ToolStatus` | 是 | — | 工具实际运行状态，由宿主更新。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `onRetry` | `(() => void)` | 否 | — | 用户请求重试时通知宿主。 |
| `defaultOpen` | `boolean` | 否 | 初始收起 | 非受控时是否默认打开。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type ToolStatus = 'pending' | 'success' | 'error'
```

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。
- [useChatStream](./useChatStream.md) · [工单示例](../examples/copilot.tsx)

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
