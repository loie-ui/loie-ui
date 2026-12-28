# Form · 表单

原生校验通过后 onFinish 收到 FormData。字段需指定 name。

## 使用示例

```tsx
import { ThemeProvider, Form, Field, Input, Button } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Form onFinish={(data) => console.log(data.get('title'))}>
        <Field label="Title" required>
          <Input name="title" />
        </Field>
        <Button type="submit" variant="primary">
          Save
        </Button>
      </Form>
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `onFinish` | `((data: FormData) => void)` | 否 | — | 校验通过且提交未取消时接收 FormData，提供后将阻止原生页面跳转。 |
| `action` | `string \| ((formData: FormData) => void \| Promise<void>)` | 否 | — | 原生表单提交的目标地址。 |
| `method` | `string` | 否 | — | 原生表单发送数据的 HTTP 方法。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `noValidate` | `boolean` | 否 | — | 提交时跳过浏览器的原生表单约束校验。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `tabIndex` | `number` | 否 | — | 控制键盘焦点顺序。-1 允许代码聚焦并跳过 Tab 遍历。 |
| `title` | `string` | 否 | — | 原生 title 提示，不能代替可见标签。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `onFocus` | `React.FocusEventHandler<HTMLFormElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLFormElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onReset` | `React.ReactEventHandler<HTMLFormElement>` | 否 | — | 表单重置事件。需要保留当前值时可取消默认重置。 |
| `onSubmit` | `React.SubmitEventHandler<HTMLFormElement>` | 否 | — | 接收原生表单的 React 提交事件。调用 preventDefault 会跳过 onFinish。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLFormElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLFormElement>` | 否 | — | 接收 React 点击事件。 |

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
