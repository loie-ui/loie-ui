# Citation · Citation

Link a numbered source. Supply children for an expandable excerpt and href for the original.

## Usage

```tsx
import { ThemeProvider, Citation } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Citation index={1} title="Travel notes" defaultOpen>
        West gate, 09:00–18:00.
      </Citation>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `index` | `number` | Yes | — | Citation number shown as supplied before the source title. |
| `title` | `string` | Yes | — | Heading displayed for this section. |
| `href` | `string` | No | — | Source URL. Valid links open in a new tab. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `defaultOpen` | `boolean` | No | Initially closed | Initial visibility when uncontrolled. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
