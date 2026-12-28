# Alert · Alert

Keep a message near the content it describes.

## Usage

```tsx
import { ThemeProvider, Alert } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Alert type="success" message="All changes saved" closable />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `message` | `React.ReactNode` | Yes | — | Main text of the notice. |
| `description` | `React.ReactNode` | No | — | Supporting detail for the heading or message. |
| `type` | `FeedbackStatus` | No | `'info'` | Notice type controlling the icon and colour. |
| `onClose` | `(() => void)` | No | — | Notifies the host when dismissal is requested. |
| `closable` | `boolean` | No | `false` | Shows a dismiss button. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type FeedbackStatus = 'info' | 'success' | 'warning' | 'error'
```

## Notes

- Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
