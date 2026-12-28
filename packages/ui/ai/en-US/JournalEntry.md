# JournalEntry · Journal entry

Pass YYYY-MM-DD or a timestamp with a time zone. Dates use the UTC calendar in the active locale.

## Usage

```tsx
import { ThemeProvider, JournalEntry } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <JournalEntry title="Wind over the hill" date="2026-06-18" location="North ridge">
        The first windmill appeared at dawn.
      </JournalEntry>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | Yes | — | Heading displayed for this section. |
| `date` | `string \| Date` | Yes | — | A calendar day (YYYY-MM-DD), an ISO timestamp or a Date. |
| `children` | `React.ReactNode` | Yes | — | Content rendered inside the component. |
| `location` | `string` | No | — | Place name displayed with the entry. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

## Notes

- Keep business state in your app. Use artwork that you may redistribute.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
