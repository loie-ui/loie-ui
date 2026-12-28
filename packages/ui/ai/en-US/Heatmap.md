# Heatmap · Heatmap

Compare cells by color and value. Use null for missing data.

## Usage

```tsx
import { ThemeProvider, Heatmap } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Heatmap
        title="Visits"
        columns={['Mon', 'Tue', 'Wed']}
        rows={[
          { label: 'East', values: [15, 6, 3] },
          { label: 'West', values: [4, 12, 18] },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | Yes | — | Heading displayed for this section. |
| `columns` | `readonly string[]` | Yes | — | Column labels in display order. |
| `rows` | `readonly { label: string; values: readonly (number \| null)[]; }[]` | Yes | — | Row labels and values in column order. Null represents missing data. |
| `onSelect` | `((row: number, column: number, value: number) => void)` | No | — | Receives row index, column index and value on selection. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
