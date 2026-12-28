# Notification · Notification

Show a message in a page corner with scrollable details. Notifications share the toast queue in their own document. Messages in an embedded preview stay inside the preview.

## Usage

```tsx
import { ThemeProvider, Notification } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Notification
        trigger="Show report"
        message="Report ready"
        description="18 journal entries exported."
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `message` | `React.ReactNode` | Yes | — | Main text of the notice. |
| `duration` | `number` | No | `5500` | Milliseconds on screen. Zero keeps it open. Waiting notices do not expire. Leaving hover or focus restarts the timer. |
| `trigger` | `string` | No | — | Button content used to open the panel. |
| `description` | `React.ReactNode` | No | — | Supporting detail for the heading or message. |
| `type` | `FeedbackStatus` | No | `'info'` | Semantic status of this notification. |
| `onClose` | `(() => void)` | No | — | Runs on dismissal or expiry. |
| `closable` | `boolean` | No | `true` | Shows a dismiss button. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `open` | `boolean` | No | Initialized by defaultOpen | Controlled visibility. Handle visibility requests in onOpenChange. |
| `defaultOpen` | `boolean` | No | Closed with a trigger, otherwise open | Initial visibility when uncontrolled. |
| `onOpenChange` | `((open: boolean) => void)` | No | — | Receives visibility requests. Update open in the parent when controlled. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type FeedbackStatus = 'info' | 'success' | 'warning' | 'error'
```

## Notes

- Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.
- See [useNotification](./useNotification.md) to update and dismiss notices by key.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
