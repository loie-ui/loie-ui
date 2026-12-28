# Result · 结果页

概括操作结果，并可提供后续入口。

## 使用示例

```tsx
import { ThemeProvider, Result } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Result
        status="success"
        title="Trip planned"
        description="Your route is in the journal."
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | 是 | — | 标题内容。 |
| `status` | `FeedbackStatus` | 否 | `'success'` | 结果的语义状态，用于决定图标和颜色。 |
| `description` | `React.ReactNode` | 否 | — | 补充标题或主消息的说明。 |
| `extra` | `React.ReactNode` | 否 | — | 结果页的额外操作区。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type FeedbackStatus = 'info' | 'success' | 'warning' | 'error'
```

## 使用建议

- 确认提示有可读的文字，并检查键盘焦点和关闭行为。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
