# Grid · 网格

使用固定列数、CSS 轨道或按 xs 到 xxl 断点指定列数。断点由 CSS 切换，服务端渲染时首屏就是正确的列数。

## 使用示例

```tsx
import { ThemeProvider, Grid, Card } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Grid columns={{ xs: 1, md: 2 }}>
        <Card>North</Card>
        <Card>South</Card>
      </Grid>
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `gap` | `Property.Gap<string \| number>` | 否 | `16` | 子项间距。数字表示像素，也可传 CSS gap 值。 |
| `columns` | `Tracks \| Partial<Record<"xs" \| "sm" \| "md" \| "lg" \| "xl" \| "xxl", Tracks>>` | 否 | `2` | 指定列数、CSS 列轨道或各断点的列配置。缺少的断点沿用较小断点的值。 |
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
| `onFocus` | `React.FocusEventHandler<HTMLDivElement>` | 否 | — | 元素或内部控件获得焦点时触发。 |
| `onBlur` | `React.FocusEventHandler<HTMLDivElement>` | 否 | — | 元素或内部控件失去焦点时触发。 |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLDivElement>` | 否 | — | 键盘按下时触发，使用 event.key 识别按键。 |
| `onClick` | `React.MouseEventHandler<HTMLDivElement>` | 否 | — | 接收 React 点击事件。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
type Tracks = number | string
```

## 使用建议

- 使用长标题和窄屏测试换行。避免依赖固定内容高度。
- 移动优先。xs 从 0 开始，sm、md、lg、xl、xxl 的最小宽度依次为 576、768、992、1200、1600 CSS 像素。未设置的断点沿用较小断点。useBreakpoint() 默认服务端返回 xs。useMediaQuery(query, initial) 支持自定义媒体查询。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
