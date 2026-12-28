# MessageFeedback · 回答反馈

有帮助和没帮助互斥，再次点击已选项可清除评分。

## 使用示例

```tsx
import { ThemeProvider, MessageFeedback } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <MessageFeedback onChange={(value) => console.log(value)} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `FeedbackValue` | 否 | 由 defaultValue 初始化 | 当前评价。传 null 表示未评价。 |
| `defaultValue` | `FeedbackValue` | 否 | `null` | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: FeedbackValue) => void)` | 否 | — | 用户修改后返回新值。受控用法需要写回 value。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type FeedbackValue = 'up' | 'down' | null
```

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
