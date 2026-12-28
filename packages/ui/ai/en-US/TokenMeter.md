# TokenMeter · Token usage

Display supplied token counts. Over-limit usage retains the actual reading and adds a warning.

## Usage

```tsx
import { ThemeProvider, TokenMeter } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <TokenMeter used={12160} limit={32000} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `used` | `number` | Yes | — | Number of tokens already consumed. |
| `limit` | `number` | Yes | — | Token budget for computing the fraction consumed. |
| `label` | `string` | No | — | Identifies the control or the data it presents. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
