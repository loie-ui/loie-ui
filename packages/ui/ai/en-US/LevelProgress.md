# LevelProgress · Level progress

Show a level and its accumulated points. The bar is capped at max.

## Usage

```tsx
import { ThemeProvider, LevelProgress } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <LevelProgress level={12} value={1200} max={1600} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `level` | `number` | Yes | — | Current level number. |
| `value` | `number` | Yes | — | Amount accumulated in the current level. |
| `max` | `number` | Yes | — | Target amount for this level. |
| `label` | `string` | No | — | Identifies the control or the data it presents. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

## Notes

- Keep business state in your app. Use artwork that you may redistribute.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
