# Drawer · Drawer

Inspect details from the edge of the screen.

## Usage

```tsx
import { ThemeProvider, Drawer } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Drawer title="Route" trigger="View route">
        <p>Harbor → West bridge → Summit</p>
      </Drawer>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | Yes | — | Heading displayed for this section. |
| `placement` | `"left" \| "right" \| "top" \| "bottom"` | No | `'right'` | Screen edge where the drawer opens. |
| `onClose` | `(() => void)` | No | — | Notifies the host when dismissal is requested. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `width` | `Property.Width<string \| number>` | No | 410 px on the sides, full width at top or bottom | Content width. A number is in CSS pixels. |
| `open` | `boolean` | No | Initialized by defaultOpen | Controlled visibility. Handle visibility requests in onOpenChange. |
| `defaultOpen` | `boolean` | No | `false` | Initial visibility when uncontrolled. |
| `onOpenChange` | `((open: boolean) => void)` | No | — | Receives visibility requests. Update open in the parent when controlled. |
| `footer` | `React.ReactNode` | No | — | Custom actions at the bottom. Omit to hide the footer. |
| `trigger` | `string` | No | — | Button content used to open the panel. |
| `maskClosable` | `boolean` | No | `true` | Allows a click on the backdrop to dismiss the dialog. |

## Notes

- Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.
- For a controlled dialog, bind open and onOpenChange={setOpen}. If filtering removes the trigger, restore focus to a persistent search field or list after closing.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
