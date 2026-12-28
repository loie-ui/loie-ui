# LoadingOverlay · 加载遮罩

加载期间阻止操作下层内容并提示进度。

## 使用示例

```tsx
import { ThemeProvider, LoadingOverlay } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <LoadingOverlay label="Syncing…">
        <div style={{ width: 240, padding: 24 }}>Journal entries</div>
      </LoadingOverlay>
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `loading` | `boolean` | 否 | `true` | 展示遮罩并阻止操作被覆盖的内容。 |
| `label` | `React.ReactNode` | 否 | — | 标注控件用途，供用户识别操作或数据。 |
| `children` | `React.ReactNode` | 否 | — | 放入组件内部的内容。 |

## 使用建议

- 确认提示有可读的文字，并检查键盘焦点和关闭行为。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
