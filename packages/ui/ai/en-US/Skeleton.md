# Skeleton · Skeleton

Reserve space before content loads.

## Usage

```tsx
import { ThemeProvider, Skeleton } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Skeleton rows={3} width={240} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `rows` | `number` | No | `3` | Number of placeholder lines. |
| `width` | `Property.Width<string \| number>` | No | `'100%'` | Content width. A number is in CSS pixels. |
| `animated` | `boolean` | No | `true` | Enables the skeleton loading animation. |

## Notes

- Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
