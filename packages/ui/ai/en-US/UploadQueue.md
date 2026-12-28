# UploadQueue · Upload queue

The host owns requests and cancellation. Use unique IDs. Increment attempt and reset progress on retry. Use updateUploadQueue to ignore canceled or stale events.

## Usage

```tsx
import { ThemeProvider, UploadQueue } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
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

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly UploadQueueItem[]` | Yes | — | Host-managed uploads. Increment attempt on retry to distinguish late progress events. |
| `accept` | `string` | No | — | File picker hint. Validate the actual file contents in the app and on the server. |
| `multiple` | `boolean` | No | `true` | Allows more than one selection at a time. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `onAdd` | `((files: File[]) => void)` | No | — | The host creates IDs, owns requests and aborts them on cancellation. |
| `onCancel` | `UploadAction` | No | — | Receives the file ID and attempt. Abort that upload in the host. |
| `onRetry` | `UploadAction` | No | — | Identifies the failed file and attempt so the host can start another upload. |
| `onRemove` | `UploadAction` | No | — | Requests removal by file ID and attempt number. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `size` | `ComponentSize` | No | Inherited from the current provider | Overrides the control size inherited from ThemeProvider. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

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

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
