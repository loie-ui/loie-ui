# ThinkingPanel · Activity panel

Show user-facing progress and retrieval summaries supplied by the application.

## Usage

```tsx
import { ThemeProvider, ThinkingPanel } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <ThinkingPanel defaultOpen>3 documents matched.</ThinkingPanel>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `children` | `React.ReactNode` | Yes | — | Content rendered inside the component. |
| `title` | `React.ReactNode` | No | Activity | Heading displayed for this section. |
| `pending` | `boolean` | No | Not marked pending | Marks the activity as still in progress. |
| `defaultOpen` | `boolean` | No | Initially closed | Initial visibility when uncontrolled. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
