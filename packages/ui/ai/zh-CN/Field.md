# Field · 表单字段

为单个输入绑定标签、提示或错误。

## 使用示例

```tsx
import { ThemeProvider, Field, Input } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Field label="Email" hint="Work address" required>
        <Input type="email" name="email" />
      </Field>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `React.ReactNode` | 是 | — | 标注控件用途，供用户识别操作或数据。 |
| `children` | `React.ReactElement<Compound, string \| React.JSXElementConstructor<any>>` | 是 | — | 单个表单控件，接收关联标签、说明和错误状态。 |
| `error` | `React.ReactNode` | 否 | — | 字段错误说明，并将错误状态关联到子控件。 |
| `hint` | `React.ReactNode` | 否 | — | 输入提示，与子控件的无障碍说明关联。 |
| `required` | `boolean` | 否 | 沿用子控件 required | 显示必填标记并向子控件传递 required。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type Compound = Pick<
  AriaAttributes,
  'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-invalid'
> & {
  id?: string
  name?: string
  form?: string
  disabled?: boolean
  required?: boolean
  className?: string
}
```

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
