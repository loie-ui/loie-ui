# RarityFilter · Rarity filter

Use arrow keys to select a tier from 1 to 5. A value of 0 includes all tiers.

## Usage

```tsx
import { ThemeProvider, RarityFilter } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <RarityFilter defaultValue={3} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `value` | `0 \| Rarity` | No | Initialized by defaultValue | Selected rarity tier. Zero includes all tiers. |
| `defaultValue` | `0 \| Rarity` | No | `0` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: 0 \| Rarity) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type Rarity = 1 | 2 | 3 | 4 | 5
```

## Notes

- Keep business state in your app. Use artwork that you may redistribute.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
