# StatPanel · Attributes

Present named values with optional units. Add a positive max to display a numeric progress bar.

## Usage

```tsx
import { ThemeProvider, StatPanel } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <StatPanel
        items={[
          { label: 'Stamina', value: 80, max: 100 },
          { label: 'Speed', value: 12, unit: ' km/h' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly StatItem[]` | Yes | — | Values and units. A positive max enables a progress bar for numeric entries. |
| `title` | `string` | No | Attributes | Heading displayed for this section. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface StatItem {
  label: string
  value: number | string
  max?: number
  unit?: string
}
```

## Notes

- Keep business state in your app. Use artwork that you may redistribute.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
