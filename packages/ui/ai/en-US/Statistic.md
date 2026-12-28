# Statistic · Statistic

Localize numbers with optional currency and percentage formatting.

## Usage

```tsx
import { ThemeProvider, Statistic } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Statistic
        title="Total"
        value={4380.5}
        formatOptions={{ style: 'currency', currency: 'EUR' }}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | Yes | — | Heading displayed for this section. |
| `value` | `string \| number` | Yes | — | Value to present. Format numeric values with formatOptions. |
| `formatOptions` | `Intl.NumberFormatOptions` | No | — | Intl.NumberFormat options used with the active locale. |
| `prefix` | `React.ReactNode` | No | — | Symbol or content before the value. |
| `suffix` | `React.ReactNode` | No | — | Unit or content after the value. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
