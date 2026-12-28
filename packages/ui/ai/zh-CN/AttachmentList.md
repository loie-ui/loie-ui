# AttachmentList · 消息附件

展示文件名和大小。size 使用字节，移除时由调用方更新 items。

## 使用示例

```tsx
import { ThemeProvider, AttachmentList } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <AttachmentList
        items={[
          { id: 'map', name: 'Map.pdf', size: 8192 },
          { id: 'list', name: 'Notes.md', size: 1024 },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly AttachmentItem[]` | 是 | — | 附件 ID、文件名、字节大小和可选的可访问地址。 |
| `onRemove` | `((id: string) => void)` | 否 | — | 通知宿主移除对应 ID 的附件。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `id` | `string` | 否 | — | 元素 ID。用于关联标签和说明，同一文档内保持唯一。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface AttachmentItem {
  id: string
  name: string
  /** File size in bytes. */
  size?: number
  url?: string
}
```

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
