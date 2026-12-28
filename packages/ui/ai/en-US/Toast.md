# Toast · Toast

Show a brief update. The timer starts when there is room, pauses on hover or focus and restarts on leave or blur. Rerendering the same text does not extend its lifetime. Change the key to repeat a message. Each toast keeps its theme above the topmost dialog in its document.

## Usage

```tsx
import { ThemeProvider, Toast } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Toast trigger="Show toast" type="success" message="Copied to clipboard" />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `message` | `React.ReactNode` | Yes | — | Main text of the notice. |
| `duration` | `number` | No | `3000` | Milliseconds on screen. Zero keeps it open. Waiting notices do not expire. Leaving hover or focus restarts the timer. |
| `trigger` | `string` | No | — | Button content used to open the panel. |
| `description` | `React.ReactNode` | No | — | Supporting detail for the heading or message. |
| `type` | `FeedbackStatus` | No | `'info'` | Semantic status of this toast. |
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
