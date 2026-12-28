# Splitter · 分栏调节

拖动分隔条或用方向键、Home 和 End 调整栏宽。

## 使用示例

```tsx
import { ThemeProvider, Splitter } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Splitter first="Index" second="Details" defaultValue={34} />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `first` | `React.ReactNode` | 是 | — | 分隔条之前的面板内容。 |
| `second` | `React.ReactNode` | 是 | — | 分隔条之后的面板内容。 |
| `value` | `number` | 否 | 由 defaultValue 初始化 | 第一块面板的宽度百分比。 |
| `defaultValue` | `number` | 否 | `42` | 第一块面板的非受控初始宽度百分比。 |
| `onChange` | `((v: number) => void)` | 否 | — | 拖动或用键盘调整时返回宽度百分比。 |
| `min` | `number` | 否 | `10` | 第一块面板的最小宽度百分比。 |
| `max` | `number` | 否 | `90` | 第一块面板的最大宽度百分比。 |

## 使用建议

- 使用长标题和窄屏测试换行。避免依赖固定内容高度。
- 受控用法要在 onChange 中更新传入的值。仅设置初始值时使用 defaultValue。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
