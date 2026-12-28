# Kbd · Keyboard shortcut

Show a keyboard chord. Bind the actual shortcut in your application.

## Usage

```tsx
import { ThemeProvider, Kbd } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Kbd keys={['Ctrl', 'K']} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `keys` | `string[]` | Yes | — | Key labels in display order. Bind the shortcut in the application. |

## Notes

- Label actions in words. Use icons and color as additional cues.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
