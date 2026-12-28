# Steps · 步骤条

用稳定的 value 标明当前步骤，不在列表里的值不会标出任何一步。可添加说明文字，禁用尚不可进入的步骤。

## 使用示例

```tsx
import { ThemeProvider, Steps } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Steps
        defaultValue="review"
        items={[
          { value: 'draft', label: 'Write' },
          { value: 'review', label: 'Review' },
          { value: 'publish', label: 'Publish' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly (Option & { description?: React.ReactNode; })[]` | 是 | — | 有序步骤。以 value 标识步骤，description 放说明。 |
| `orientation` | `"horizontal" \| "vertical"` | 否 | `'horizontal'` | 导航项的排列方向。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 当前步骤的 value，未匹配时不标记当前或已完成的步骤。 |
| `defaultValue` | `string` | 否 | 首个可用项 | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: string) => void)` | 否 | — | 用户修改后返回新值。受控用法需要写回 value。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type Option = { label: string; value: string; disabled?: boolean }
```

## 使用建议

- 保留键盘焦点与当前项标记。切换语言时保持选项标识稳定。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
