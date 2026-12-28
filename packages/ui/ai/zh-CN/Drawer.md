# Drawer · 抽屉

从页面边缘展开详情，关闭后回到原位置。

## 使用示例

```tsx
import { ThemeProvider, Drawer } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <Drawer title="Route" trigger="View route">
        <p>Harbor → West bridge → Summit</p>
      </Drawer>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | 是 | — | 标题内容。 |
| `placement` | `"left" \| "right" \| "top" \| "bottom"` | 否 | `'right'` | 抽屉从屏幕哪一侧进入。 |
| `onClose` | `(() => void)` | 否 | — | 用户请求关闭时通知宿主。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |
| `width` | `Property.Width<string \| number>` | 否 | 左右 410 px，上下占满可用宽度 | 内容区域宽度。数字表示 CSS 像素。 |
| `open` | `boolean` | 否 | 由 defaultOpen 初始化 | 受控开关。用 onOpenChange 接收打开或关闭请求。 |
| `defaultOpen` | `boolean` | 否 | `false` | 非受控时是否默认打开。 |
| `onOpenChange` | `((open: boolean) => void)` | 否 | — | 请求显示或隐藏时返回目标状态。传了 open 时需由父级更新。 |
| `footer` | `React.ReactNode` | 否 | — | 抽屉底部的自定义操作区，省略时不渲染。 |
| `trigger` | `string` | 否 | — | 用于打开面板的按钮内容。 |
| `maskClosable` | `boolean` | 否 | `true` | 点击弹窗外的遮罩是否可取消。 |

## 使用建议

- 确认提示有可读的文字，并检查键盘焦点和关闭行为。
- 受控模式同时设置 open 与 onOpenChange={setOpen}。如果关闭后触发按钮已被筛选移除，请将焦点移到仍可见的搜索框或列表。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
