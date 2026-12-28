# Breadcrumb · Breadcrumb

Supply links or actions in hierarchical order. The final item identifies the current page.

## Usage

```tsx
import { ThemeProvider, Breadcrumb } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Breadcrumb items={[{ label: 'Archive', href: './' }, { label: 'Field notes' }]} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly { label: string; href?: string; onClick?: () => void; }[]` | Yes | — | Path from ancestors to the current page. The last item is current. |
| `separator` | `React.ReactNode` | No | — | Content between breadcrumb levels. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Keep keyboard focus and the current item visible. Keep option identifiers stable when translating labels.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
