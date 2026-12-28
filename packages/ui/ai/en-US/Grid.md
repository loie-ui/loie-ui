# Grid · Grid

Use a count, CSS tracks, or responsive values from xs through xxl. CSS switches the breakpoints, so server-rendered pages start with the right columns.

## Usage

```tsx
import { ThemeProvider, Grid, Card } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Grid columns={{ xs: 1, md: 2 }}>
        <Card>North</Card>
        <Card>South</Card>
      </Grid>
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `gap` | `Property.Gap<string \| number>` | No | `16` | Space between children in pixels or a CSS gap value. |
| `columns` | `Tracks \| Partial<Record<"xs" \| "sm" \| "md" \| "lg" \| "xl" \| "xxl", Tracks>>` | No | `2` | Column count, CSS track list or responsive map. Missing breakpoints inherit the last smaller value. |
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

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type Tracks = number | string
```

## Notes

- Check wrapping with long labels and narrow screens. Avoid fixed content heights.
- Mobile first. xs starts at 0. Minimum viewport widths for sm, md, lg, xl and xxl are 576, 768, 992, 1200 and 1600 CSS px. Missing values inherit from smaller breakpoints. useBreakpoint() returns xs during SSR by default. useMediaQuery(query, initial) accepts a custom media query.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
