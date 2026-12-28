# UploadQueue · 上传队列

宿主负责请求和取消。文件 ID 唯一，重试时递增 attempt 并重置进度。用 updateUploadQueue 忽略已取消或过期的事件。

## 使用示例

```tsx
import { ThemeProvider, UploadQueue } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <UploadQueue
        items={[
          { id: 'f1', name: 'notes.pdf', attempt: 1, status: 'uploading', progress: 67 },
          { id: 'f2', name: 'index.json', attempt: 2, status: 'success' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## 属性

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly UploadQueueItem[]` | 是 | — | 由宿主维护的文件队列。重试时增加 attempt，防止旧进度覆盖新进度。 |
| `accept` | `string` | 否 | — | 文件选择器的类型提示。文件内容还需由应用与服务器核验。 |
| `multiple` | `boolean` | 否 | `true` | 允许用户在同一次操作中选择多项。 |
| `disabled` | `boolean` | 否 | 不主动禁用 | 禁用用户操作。 |
| `onAdd` | `((files: File[]) => void)` | 否 | — | 接收选中的文件。宿主负责分配 ID、上传和中止。 |
| `onCancel` | `UploadAction` | 否 | — | 传回文件 ID 和尝试序号。由宿主中止对应上传。 |
| `onRetry` | `UploadAction` | 否 | — | 传回失败文件的 ID 和尝试序号，供宿主开始下一次上传。 |
| `onRemove` | `UploadAction` | 否 | — | 按文件 ID 和尝试序号请求从队列移除。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `size` | `ComponentSize` | 否 | 继承当前主题配置 | 局部尺寸，覆盖当前 ThemeProvider 的控件尺寸。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface UploadQueueItem {
  /** A stable, unique ID independent of the filename. */
  id: string
  name: string
  /** Increment when starting a retry, before dispatching any new progress. */
  attempt: number
  status: 'queued' | 'uploading' | 'success' | 'error' | 'canceled'
  progress?: number
  error?: string
}

type UploadAction = (id: string, attempt: number) => void

type ComponentSize = 'small' | 'medium' | 'large'
```

## 使用建议

- 为输入控件关联可见标签。提交表单时给原生字段设置 name。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
