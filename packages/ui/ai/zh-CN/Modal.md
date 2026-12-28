# Modal · 对话框

在当前页确认操作，可等待异步提交。

## 使用示例

```tsx
import { ThemeProvider, Modal } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Modal title="Save changes?" trigger="Save journal">
        The new version replaces your draft.
      </Modal>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | 是 | — | 标题内容。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `footer` | `React.ReactNode` | 否 | 取消和确定按钮 | 自定义底部操作区。传 null 隐藏默认按钮。 |
| `trigger` | `string` | 否 | — | 用于打开面板的按钮内容。 |
| `width` | `Property.Width<string \| number>` | 否 | 480 px，受视口限制 | 内容区域宽度。数字表示 CSS 像素。 |
| `onCancel` | `(() => void)` | 否 | — | 用户取消操作时调用。 |
| `onOk` | `(() => void \| boolean \| Promise<boolean \| void>)` | 否 | — | 确认时调用。返回 false 保持弹窗打开，Promise 被拒绝后允许重试。 |
| `okText` | `React.ReactNode` | 否 | 确定 | 确认操作的按钮文案。 |
| `cancelText` | `React.ReactNode` | 否 | 取消 | 取消操作的按钮文案。 |
| `maskClosable` | `boolean` | 否 | `true` | 点击弹窗外的遮罩是否可取消。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `open` | `boolean` | 否 | 由 defaultOpen 初始化 | 受控开关。用 onOpenChange 接收打开或关闭请求。 |
| `defaultOpen` | `boolean` | 否 | `false` | 非受控时是否默认打开。 |
| `onOpenChange` | `((open: boolean) => void)` | 否 | — | 请求显示或隐藏时返回目标状态。传了 open 时需由父级更新。 |

## 使用建议

- 确认提示有可读的文字，并检查键盘焦点和关闭行为。
- 受控模式同时设置 open 与 onOpenChange={setOpen}。如果关闭后触发按钮已被筛选移除，请将焦点移到仍可见的搜索框或列表。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
