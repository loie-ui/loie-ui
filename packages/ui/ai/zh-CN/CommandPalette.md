# CommandPalette · 命令面板

按标签或关键词检索，用方向键选择，回车确认，通过 onChange 得到命令。入口按钮的名称固定，可用 trigger 自定。可在单个实例启用 Ctrl 或 Cmd + K 快捷键。

## 使用示例

```tsx
import { ThemeProvider, CommandPalette } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <CommandPalette
        items={[
          { label: 'New entry', value: 'create', keywords: ['draft'] },
          { label: 'Search archive', value: 'search' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly (Option & { keywords?: string[]; })[]` | 是 | — | 命令、显示名和搜索关键词。用 onChange 分派选中的命令。 |
| `placeholder` | `string` | 否 | 输入关键词… | 未输入或未选择时的提示文字，仍需为控件提供标签。 |
| `shortcut` | `boolean` | 否 | `false` | 启用 Ctrl/Cmd+K。一个文档只给一个命令面板绑定。 |
| `trigger` | `React.ReactNode` | 否 | 面板的无障碍名称或“命令面板” | 用于打开面板的按钮内容。 |
| `open` | `boolean` | 否 | 由 defaultOpen 初始化 | 受控开关。用 onOpenChange 接收打开或关闭请求。 |
| `defaultOpen` | `boolean` | 否 | `false` | 非受控时是否默认打开。 |
| `onOpenChange` | `((open: boolean) => void)` | 否 | — | 请求显示或隐藏时返回目标状态。传了 open 时需由父级更新。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `value` | `string` | 否 | 由 defaultValue 初始化 | 受控命令值。入口标签由 trigger 或面板名决定。 |
| `defaultValue` | `string` | 否 | `''` | 非受控初值。与 value 二选一。 |
| `onChange` | `((value: string) => void)` | 否 | — | 选中命令时接收命令值，由宿主执行对应操作。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type Option = { label: string; value: string; disabled?: boolean }
```

## 使用建议

- 保留键盘焦点与当前项标记。切换语言时保持选项标识稳定。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
