# CodeBlock · Code block

Display and copy plain code text without evaluating it.

## Usage

```tsx
import { ThemeProvider, CodeBlock } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <CodeBlock language="TypeScript" code="const stars: number = 5" />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `code` | `string` | Yes | — | Source displayed and copied as plain text. |
| `language` | `string` | No | Code | Language label displayed above the code. |
| `copyable` | `boolean` | No | `true` | Shows the copy button for the code. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
