# useNotification

Open a progress notice, then update it with the result. Keep a key for each pending operation so a late response cannot change the message for another task.

Call the hook inside a component. Render `{holder}` once under the appropriate ThemeProvider. It inherits the theme, language, size and document there. Server rendering creates no browser nodes.

```tsx
import { Button, useNotification } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function SaveButton({ save }: { save: () => Promise<void> }) {
  const { holder, open, update } = useNotification({ maxCount: 3 })
  async function handleSave() {
    const key = open({ message: 'Saving…', duration: 0 })
    try {
      await save()
      update(key, { type: 'success', message: 'Saved', duration: 3000 })
    } catch {
      update(key, { type: 'error', message: 'Could not save. Please retry.' })
    }
  }
  return (
    <>
      {holder}
      <Button onClick={handleSave}>Save</Button>
    </>
  )
}
```

## Methods

| Call | Behavior |
| --- | --- |
| `open(options)` | Returns a string key. Passing an existing key replaces the entire notice in place. |
| `update(key, patch)` | Changes only the supplied fields. Missing and dismissed keys are ignored. |
| `close(key)` | Dismisses one notice owned by this hook. |
| `closeAll()` | Clears visible and waiting notices for this hook. |

## Options and timing

`open` takes `NotificationOptions`. Supply `message` and optionally `key`, `kind`, `description`, `type`, `duration`, `closable`, `onClose` and `className`. Supported status types are info, success, warning and error.

`kind` defaults to notification, displayed in a corner for 5500 ms. A toast appears in the center for 3000 ms. Pass `duration: 0` to keep it open. Time waiting for space does not count. Text, status or duration changes restart the timer. Rendering identical text does not. Hover and focus pause the timer, which restarts on exit.

`maxCount` defaults to 5, including waiting notices. Finite values are truncated and clamped to 1–100. Other values use the default. The oldest item leaves first when full. Notices share space in the current document and appear inside its topmost dialog.

Opening preserves focus. When a dismissible notice has focus, Escape dismisses it and returns focus when possible. With `closable: false`, close it programmatically. Dismissal, expiry and eviction each fire the latest onClose once. Replacement and unmount do not. Late calls after unmount are ignored.

[Notification](./Notification.md) · [Toast](./Toast.md) · [ThemeProvider](./ThemeProvider.md)

## Related types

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
