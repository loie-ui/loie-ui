# ChoiceGroup · 卡片选择

用图标和说明帮助判断选项。默认单选，multiple 可多选，选中结果均为数组。

## 使用示例

```tsx
import { ThemeProvider, ChoiceGroup, Icon } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <ChoiceGroup
        label="View"
        defaultValue={['map']}
        options={[
          {
            label: 'Map',
            value: 'map',
            icon: <Icon name="map" />,
            description: 'Explore nearby places',
          },
          {
            label: 'List',
            value: 'list',
            icon: <Icon name="list" />,
            description: 'Sort by distance',
          },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `options` | `readonly ChoiceOption[]` | 是 | — | 可选项及其显示文案。使用稳定的 value 标识每项。 |
| `label` | `React.ReactNode` | 否 | — | 标注控件用途，供用户识别操作或数据。 |
| `multiple` | `boolean` | 否 | `false` | 允许用户在同一次操作中选择多项。 |
| `value` | `readonly string[]` | 否 | 由 defaultValue 初始化 | 选中的 value 数组。单选也使用数组，最多一项。 |
| `defaultValue` | `readonly string[]` | 否 | `[]` | 非受控初值。与 value 二选一。 |
| `onChange` | `((values: string[]) => void)` | 否 | — | 返回更新后的选中值数组，与提交答案是独立事件。 |
| `max` | `number` | 否 | 多选不限制数量 | 多选时的数量上限。单选只能选一项。 |
| `required` | `boolean` | 否 | 可选填 | 要求提供有效值，表单提交前会检查。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `name` | `string` | 否 | — | 提交表单时使用的字段名。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |
| `form` | `string` | 否 | — | 关联表单的 ID，可用于表单外的控件。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `size` | `ComponentSize` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `aria-describedby` | `string` | 否 | — | 描述文本的元素 ID，多个 ID 用空格分隔。 |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | 否 | — | 向辅助技术说明当前值未通过校验。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `aria-labelledby` | `string` | 否 | — | 提供无障碍名称的一个或多个元素 ID。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface ChoiceOption extends Option {
  icon?: ReactNode
  description?: string
}

type Option = { label: string; value: string; disabled?: boolean }

type ComponentSize = 'small' | 'medium' | 'large'
```

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
