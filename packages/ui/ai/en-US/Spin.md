# Spin · Spin

Indicate work in progress.

## Usage

```tsx
import { ThemeProvider, Spin } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Spin label="Saving…" />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `label` | `React.ReactNode` | No | — | Identifies the control or the data it presents. |
| `size` | `number` | No | `20` | Display size in CSS pixels. |

## Notes

- Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
