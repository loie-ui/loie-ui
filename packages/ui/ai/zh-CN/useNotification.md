# useNotification

保存或导出时，先显示进度，再用返回的键更新同一条通知。每个异步任务保留自己的键，避免迟到的结果改掉其他任务的提示。

在组件内调用 Hook，把 `{holder}` 渲染一次，放在需要的 ThemeProvider 下。通知沿用挂载处的主题、语言、尺寸和所属文档。服务端渲染不会新建浏览器节点。

```tsx
import { Button, useNotification } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function SaveButton({ save }: { save: () => Promise<void> }) {
  const { holder, open, update } = useNotification({ maxCount: 3 })
  async function handleSave() {
    const key = open({ message: '正在保存…', duration: 0 })
    try {
      await save()
      update(key, { type: 'success', message: '已保存', duration: 3000 })
    } catch {
      update(key, { type: 'error', message: '保存失败，请重试' })
    }
  }
  return (
    <>
      {holder}
      <Button onClick={handleSave}>保存</Button>
    </>
  )
}
```

## 方法

| 调用 | 行为 |
| --- | --- |
| `open(options)` | 返回字符串键。传入已有 key 会原位替换整条通知。 |
| `update(key, patch)` | 只修改指定属性。已关闭或不存在的键会被忽略。 |
| `close(key)` | 关闭这个实例中对应的通知。 |
| `closeAll()` | 清除此实例已显示和等待中的通知。 |

## 选项和时机

`open` 接受 `NotificationOptions`。必填 `message`，可选 `key`、`kind`、`description`、`type`、`duration`、`closable`、`onClose` 和 `className`。状态 type 支持 info、success、warning 和 error。

`kind` 默认 notification，在一角显示 5500 毫秒。toast 居中显示 3000 毫秒。`duration: 0` 保持显示。等候显示的时间不计入时长。文字、状态或时长改变时重新计时。同样文字的重复渲染不延长时间。悬停和聚焦会暂停，离开后重新计时。

`maxCount` 默认 5，含等待项。有限数取整后限制在 1 至 100，其他值回退到默认数量。超过上限先移除最早的一条。可见通知与同一文档的其他提示共享空间，弹窗打开时进入最上层。

显示时保留当前焦点。聚焦可关闭的通知后按 Esc 关闭并尝试返回原控件。`closable: false` 隐藏关闭按钮，仍能调用 close。关闭、超时和因数量上限被移除时调用最后设置的 onClose 一次。原位替换和组件卸载不调用。卸载后到达的结果会被忽略。

[Notification](./Notification.md) · [Toast](./Toast.md) · [ThemeProvider](./ThemeProvider.md)

## 相关类型

```ts
interface NotificationApi {
  /** Render once inside the intended ThemeProvider. */
  readonly holder: ReactElement
  /** Returns the supplied key or a generated key owned by this hook. */
  open(options: NotificationOptions): string
  /** Patch an existing notice. Unknown keys are ignored. */
  update(key: string, patch: NotificationUpdate): void
  close(key: string): void
  closeAll(): void
}

interface NotificationOptions extends AlertProps {
  /** Supplying an existing key replaces that notice without changing its position. */
  key?: string
  /** Defaults to a corner notification. Use toast for a centred update. */
  kind?: 'notification' | 'toast'
  /** Milliseconds, or zero to keep the notice until dismissed. */
  duration?: number
}

interface AlertProps {
  message: Content
  description?: Content
  type?: FeedbackStatus
  onClose?: () => void
  closable?: boolean
  className?: string
}

type Content = React.ReactNode

type FeedbackStatus = 'info' | 'success' | 'warning' | 'error'

type NotificationUpdate = Partial<Omit<NotificationOptions, 'key'>>

interface UseNotificationOptions {
  /** Includes notices waiting for room. Defaults to 5. Finite values are truncated and clamped to 1–100. */
  maxCount?: number
}
```
