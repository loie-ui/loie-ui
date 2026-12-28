# Splitter · Splitter

Drag the handle or use arrows, Home and End.

## Usage

```tsx
import { ThemeProvider, Splitter } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Splitter first="Index" second="Details" defaultValue={34} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `first` | `React.ReactNode` | Yes | — | Content of the pane before the divider. |
| `second` | `React.ReactNode` | Yes | — | Content of the pane after the divider. |
| `value` | `number` | No | Initialized by defaultValue | Controlled width of the first pane as a percentage. |
| `defaultValue` | `number` | No | `42` | Initial percentage width of the first pane. |
| `onChange` | `((v: number) => void)` | No | — | Receives the width percentage after a drag or keyboard adjustment. |
| `min` | `number` | No | `10` | Minimum width percentage of the first pane. |
| `max` | `number` | No | `90` | Maximum width percentage of the first pane. |

## Notes

- Check wrapping with long labels and narrow screens. Avoid fixed content heights.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
