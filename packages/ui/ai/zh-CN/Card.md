# Card · 卡片

使用 title、extra、footer 组合面板。

## 使用示例

```tsx
import { ThemeProvider, Card, Button } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Card title="Journal" footer={<Button>Read</Button>}>
        Along the river
      </Card>
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | 否 | — | 标题内容。 |
| `extra` | `React.ReactNode` | 否 | — | 标题旁的附加操作或说明。 |
| `footer` | `React.ReactNode` | 否 | — | 正文下方的操作或说明区域。 |
| `ornament` | `boolean` | 否 | neutral 关闭，其他主题开启 | 控制卡片本身的装饰，不影响其他组件。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `tabIndex` | `number` | 否 | — | 控制键盘焦点顺序。-1 允许代码聚焦并跳过 Tab 遍历。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `onFocus` | `React.FocusEventHandler<HTMLDivElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLDivElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLDivElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLDivElement>` | 否 | — | 接收 React 点击事件。 |

## 使用建议

- 同时检查空数据、长文本和不同区域的数值格式。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
