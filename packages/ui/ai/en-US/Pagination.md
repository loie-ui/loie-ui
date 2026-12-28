# Pagination · Pagination

Set total records and pageSize. Page numbers start at 1.

## Usage

```tsx
import { ThemeProvider, Pagination } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Pagination total={72} pageSize={12} defaultValue={2} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `total` | `number` | Yes | — | Total number of records. Page numbers are one-based. |
| `pageSize` | `number` | No | `10` | Number of records on each page. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `value` | `number` | No | Initialized by defaultValue | Controlled page number, starting at 1. |
| `defaultValue` | `number` | No | `1` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: number) => void)` | No | — | Receives the requested one-based page number. |

## Notes

- Keep keyboard focus and the current item visible. Keep option identifiers stable when translating labels.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
