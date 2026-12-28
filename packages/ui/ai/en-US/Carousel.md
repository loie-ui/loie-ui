# Carousel · Carousel

Cycle through slides using previous and next. The first index is 0.

## Usage

```tsx
import { ThemeProvider, Carousel } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Carousel items={['Sunrise', 'Noon', 'Dusk']} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly React.ReactNode[]` | Yes | — | Slides in display order. |
| `index` | `number` | No | Initialized by defaultIndex | Controlled zero-based slide index. |
| `defaultIndex` | `number` | No | `0` | Initial zero-based slide index when uncontrolled. |
| `onChange` | `((index: number) => void)` | No | — | Receives the next zero-based slide index. |
| `label` | `string` | No | Carousel | Identifies the control or the data it presents. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
