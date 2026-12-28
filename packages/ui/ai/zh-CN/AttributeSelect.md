# AttributeSelect · 属性筛选

按属性、运算符和值组合筛选条件。切换属性会清除旧值。

## 使用示例

```tsx
import { ThemeProvider, AttributeSelect } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <AttributeSelect
        fields={[
          {
            value: 'stage',
            label: 'Stage',
            options: [
              { value: 'prod', label: 'Production' },
              { value: 'test', label: 'Test' },
            ],
          },
          {
            value: 'region',
            label: 'Region',
            options: [
              { value: 'east', label: 'East' },
              { value: 'west', label: 'West' },
            ],
          },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `fields` | `readonly Attribute[]` | 是 | — | 可筛选字段及各自选项。更换字段会清除上一字段的值。 |
| `value` | `AttributeValue` | 否 | 由 defaultValue 初始化 | 由字段、操作符和选中值数组组成的完整条件。 |
| `defaultValue` | `AttributeValue` | 否 | 首个可用字段、属于、值为空 | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: AttributeValue) => void)` | 否 | — | 接收完整条件。切换字段时自动清空旧值。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type Attribute = {
  value: string
  label: string
  options: readonly TreeOption[]
  disabled?: boolean
}

interface TreeOption extends Option {
  children?: readonly TreeOption[]
  group?: string
  keywords?: string[]
  description?: string
}

type Option = { label: string; value: string; disabled?: boolean }

type AttributeValue = { field: string; operator: 'is' | 'not'; values: string[] }
```

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
