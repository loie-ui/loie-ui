# Radio · 单选按钮

相同 name 的单选按钮共享选中状态。监听原生 change 事件。

## 使用示例

```tsx
import { ThemeProvider, Space, Radio } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Space>
        <Radio name="pace" value="slow" defaultChecked>
          Slow
        </Radio>
        <Radio name="pace" value="fast">
          Fast
        </Radio>
      </Space>
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `ComponentSize` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `disabled` | `boolean` | 否 | — | 禁用用户操作。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `value` | `string \| number \| readonly string[]` | 否 | — | 勾选时随表单提交的值。勾选状态由 checked 控制。 |
| `defaultChecked` | `boolean` | 否 | — | 非受控时的初始勾选状态。 |
| `autoFocus` | `boolean` | 否 | — | 首次挂载时请求焦点。 |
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
| `onFocus` | `React.FocusEventHandler<HTMLInputElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLInputElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onChange` | `React.ChangeEventHandler<HTMLInputElement, HTMLInputElement>` | 否 | — | 接收 React 变更事件，从 event.currentTarget.checked 读取勾选状态。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLInputElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLInputElement>` | 否 | — | 接收 React 点击事件。 |
| `checked` | `boolean` | 否 | 由 defaultChecked 初始化 | 受控勾选状态。与 defaultChecked 二选一。 |
| `required` | `boolean` | 否 | — | 要求提供有效值，表单提交前会检查。 |
| `ref` | `React.Ref<HTMLInputElement>` | 否 | — | 获取底层元素，用于聚焦、测量或表单操作。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type ComponentSize = 'small' | 'medium' | 'large'
```

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
