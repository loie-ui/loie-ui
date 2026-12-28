# Link · Link

Navigate with an anchor. New tabs default to noopener.

## Usage

```tsx
import { ThemeProvider, Link } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Link href="#/themes">Explore themes</Link>
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `download` | `any` | No | — | Requests a download and optionally suggests a filename. |
| `href` | `string` | No | — | Destination URL of the link. |
| `target` | `React.HTMLAttributeAnchorTarget` | No | — | Browsing context for the link, such as _blank. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `tabIndex` | `number` | No | — | Controls tab order. Use -1 for programmatic focus outside the tab sequence. |
| `title` | `string` | No | — | Native title hint. Also provide a visible label where needed. |
| `rel` | `string` | No | noopener noreferrer for _blank | Link relationship. Can restrict referrer information for a new tab. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `onFocus` | `React.FocusEventHandler<HTMLAnchorElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<HTMLAnchorElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLAnchorElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLAnchorElement>` | No | — | Receives the React click event. |

## Notes

- Label actions in words. Use icons and color as additional cues.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
