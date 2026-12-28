# RunTimeline · 执行时间线

通过 parallel 标识并行组，只传入可公开的步骤和进度。失败项可重试，运行中或排队中的步骤可请求取消，最终状态由宿主更新。

## 使用示例

```tsx
import { ThemeProvider, RunTimeline } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="zh-CN">
      <RunTimeline
        items={[
          { id: 'start', title: 'Read itinerary', status: 'success' },
          { id: 'rail', title: 'Look up rail fares', status: 'running', parallel: 'A' },
          {
            id: 'bus',
            title: 'Look up bus fares',
            status: 'error',
            parallel: 'A',
            description: 'Request timed out.',
          },
        ]}
        onRetry={(id) => console.log('Retry', id)}
        onCancel={(id) => console.log('Cancel', id)}
      />
    </ThemeProvider>
  )
}
```

## 属性

表中列出自定义属性和常用原生属性。完整类型请查看随包发布的声明文件。

| 名称 | 类型 | 必填 | 默认值或省略时 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `readonly RunStep[]` | 是 | — | 工具运行阶段及状态。重试和取消按阶段 ID 处理。 |
| `onRetry` | `((id: string) => Operation)` | 否 | — | 宿主按阶段 ID 重试对应任务。 |
| `onCancel` | `((id: string) => Operation)` | 否 | — | 宿主按阶段 ID 中止对应任务。 |
| `className` | `string` | 否 | — | 附加的 CSS 类名，保留组件自身的样式类。 |
| `style` | `React.CSSProperties` | 否 | — | 局部 React 内联样式。尺寸或定位覆盖可能影响布局。 |
| `aria-label` | `string` | 否 | — | 无障碍名称。没有可见标签时说明控件用途。 |

### 相关类型

以下声明说明数据结构，可从包入口导入的类型见 manifest.json 的 exported 字段。

```ts
interface RunStep {
  id: string
  title: string
  status: RunStatus
  description?: ReactNode
  /** Steps with the same nonempty label belong to one parallel group. */
  parallel?: string
}

type RunStatus = 'pending' | 'running' | 'success' | 'error' | 'cancelled'

type Operation = void | Promise<void>
```

## 使用建议

- 组件只处理界面交互。检索、模型调用、权限和存储由应用负责。

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [主题](./themes.md)
