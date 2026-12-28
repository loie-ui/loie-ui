# Result · Result

Summarize an outcome and offer next steps.

## Usage

```tsx
import { ThemeProvider, Result } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Result
        status="success"
        title="Trip planned"
        description="Your route is in the journal."
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | Yes | — | Heading displayed for this section. |
| `status` | `FeedbackStatus` | No | `'success'` | Semantic outcome used to choose the status icon and colour. |
| `description` | `React.ReactNode` | No | — | Supporting detail for the heading or message. |
| `extra` | `React.ReactNode` | No | — | Additional actions for this result. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type FeedbackStatus = 'info' | 'success' | 'warning' | 'error'
```

## Notes

- Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
