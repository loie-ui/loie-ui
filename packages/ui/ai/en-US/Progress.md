# Progress · Progress

Pass a percentage from 0 to 100 or omit it for indeterminate progress.

## Usage

```tsx
import { ThemeProvider, Progress } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Progress percent={72} label="Index" />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `percent` | `number` | No | Indeterminate progress | Progress as a percentage between 0 and 100. |
| `label` | `string` | No | Progress | Identifies the control or the data it presents. |
| `showInfo` | `boolean` | No | `true` | Displays the numeric progress next to the bar. |
| `status` | `"success" \| "normal" \| "error"` | No | `'normal'` | Semantic state of the progress bar. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
