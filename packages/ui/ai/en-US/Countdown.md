# Countdown · Countdown

Supply a Date or Unix milliseconds. onFinish fires once when the deadline passes.

## Usage

```tsx
import { ThemeProvider, Countdown } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Countdown target={Date.UTC(2030, 0, 1)} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `target` | `number \| Date` | Yes | — | Deadline as a Date or Unix milliseconds. |
| `onFinish` | `(() => void)` | No | — | Notifies the host when the countdown expires. |
| `label` | `string` | No | Countdown | Identifies the control or the data it presents. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
