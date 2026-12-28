# FluidCursor · Fluid cursor

Mount once inside ThemeProvider. Cursor states follow the target. Reduced motion suppresses trails.

## Usage

```tsx
import { ThemeProvider, FluidCursor } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <div>
        <FluidCursor />
        <span data-au-cursor="help">Hover for help</span>
      </div>
    </ThemeProvider>
  )
}
```

## Props

This component takes no props.

## Notes

- Label actions in words. Use icons and color as additional cues.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
