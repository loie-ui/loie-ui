# Sender · 消息发送器

默认 Enter 发送，Shift + Enter 换行。submitOn 可切换到 Ctrl / ⌘ + Enter 或仅点按钮发送。autoSize 可限制输入行数。输入法选词和长按回车不会重复发送。受控草稿由应用清空。

## 使用示例

```tsx
import { ThemeProvider, Sender } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Sender
        autoSize={{ minRows: 1, maxRows: 5 }}
        maxLength={500}
        onSend={(message) => console.log(message)}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 父级保存的草稿。收到 onSend 后由父级清空。 |
| `defaultValue` | `string` | 否 | `''` | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: string) => void)` | 否 | — | 输入变化时接收完整字符串。 |
| `onSend` | `((message: string) => void)` | 否 | — | 发送去掉首尾空白的非空消息。受控模式下由父级清空或恢复草稿。 |
| `busy` | `boolean` | 否 | 没有外部忙碌标记 | 已有操作正在处理，暂时禁止重复触发。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `onStop` | `(() => void)` | 否 | — | 请求停止当前生成。回调中应同步中止实际连接。 |
| `placeholder` | `string` | 否 | 输入消息… | 未输入或未选择时的提示文字，仍需为控件提供标签。 |
| `label` | `string` | 否 | 消息内容 | 标注控件用途，供用户识别操作或数据。 |
| `maxLength` | `number` | 否 | — | 用户输入的最长长度，按 UTF-16 码元计。 |
| `submitOn` | `"button" \| "enter" \| "mod-enter"` | 否 | `'enter'` | 选择回车、Ctrl/Cmd+Enter 或仅按钮提交。输入法组字期间不会提交。 |
| `autoSize` | `boolean \| { minRows?: number; maxRows?: number; }` | 否 | `false` | 随消息增高。传 true 时为 1–6 行，可用 minRows 和 maxRows 设限。 |
| `actions` | `React.ReactNode` | 否 | — | 操作区中的控件。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。
- [useChatStream](./useChatStream.md) · [工单示例](../examples/copilot.tsx)
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
