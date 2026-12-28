# Segmented · 分段选择

一组互斥选项。支持受控值和方向键选择。受控值不在选项里时不选中任何一项。

## 使用示例

```tsx
import { ThemeProvider, Segmented } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Segmented
        options={[
          { value: 'list', label: 'List' },
          { value: 'grid', label: 'Grid' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `options` | `readonly Option[]` | 是 | — | 可选项及其显示文案。使用稳定的 value 标识每项。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 受控选项值，与选项的 value 精确匹配。 |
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
