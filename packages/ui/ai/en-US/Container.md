# Container · Container

Center content inside a width limit.

## Usage

```tsx
import { ThemeProvider, Container, Card } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Container maxWidth={360}>
        <Card>Travel log</Card>
      </Container>
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `maxWidth` | `Property.MaxWidth<string \| number>` | No | `1200` | Maximum width of the centred container. Numeric values are pixels. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `tabIndex` | `number` | No | — | Controls tab order. Use -1 for programmatic focus outside the tab sequence. |
| `title` | `string` | No | — | Native title hint. Also provide a visible label where needed. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `onFocus` | `React.FocusEventHandler<HTMLDivElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<HTMLDivElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLDivElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLDivElement>` | No | — | Receives the React click event. |

## Notes

- Check wrapping with long labels and narrow screens. Avoid fixed content heights.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
