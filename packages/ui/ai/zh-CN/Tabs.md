# Tabs · 选项卡

用方向键、Home 和 End 切换。未指定初始值时显示首个可用面板。value 匹配不到标签时不选中任何一项，显示“没有匹配的内容”。设 loading 可在等待匹配时显示加载提示。value 指向禁用标签时仍显示它的内容，键盘跳过该标签。隐藏面板默认保留草稿，destroyInactive 可卸载其内容。

## 使用示例

```tsx
import { ThemeProvider, Tabs } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Tabs
        items={[
          { label: 'Map', value: 'map', children: 'Northern shore' },
          { label: 'Notes', value: 'notes', children: 'Meet at sunrise.' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly (Option & { children?: React.ReactNode; })[]` | 是 | — | 用 value 关联标签与面板，children 放该页内容。 |
| `variant` | `"line" \| "card" \| "pill"` | 否 | `'line'` | 标签外观，可用下划线、卡片或胶囊样式。 |
| `position` | `"left" \| "top"` | 否 | `'top'` | 标签栏相对内容面板的位置。 |
| `loading` | `boolean` | 否 | `false` | 选项仍在加载且没有匹配标签时显示加载提示，已有匹配面板继续可用。 |
| `destroyInactive` | `boolean` | 否 | `false` | 切走时卸载隐藏面板，面板内部的输入状态会丢失。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 受控标签值。没有匹配项时显示空状态。命中禁用项仍保留该面板。 |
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
