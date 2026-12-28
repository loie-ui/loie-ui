# BackTop · Back to top

Appears at the specified scroll threshold. Set target to a scroll container ref to use it instead of the window.

## Usage

```tsx
import { ThemeProvider, BackTop } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <BackTop threshold={0} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `threshold` | `number` | No | `320` | Set to zero to display a static control, including in a preview. |
| `target` | `React.RefObject<HTMLElement \| null>` | No | Current window | Ref to a scroll container. Omit to scroll the window. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Keep keyboard focus and the current item visible. Keep option identifiers stable when translating labels.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
