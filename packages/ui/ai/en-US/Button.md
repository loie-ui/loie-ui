# Button · Button

Combine tone and variant, override the provider size when needed. Use type="submit" to submit a form.

## Usage

```tsx
import { ThemeProvider, Space, Button } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Space>
        <Button variant="primary">Save</Button>
        <Button variant="soft" tone="success">
          Success
        </Button>
        <Button variant="outline" tone="danger">
          Error
        </Button>
        <Button disabled>Cancel</Button>
        <Button loading>Sync</Button>
      </Space>
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `variant` | `"danger" \| "primary" \| "outline" \| "ghost" \| "solid" \| "soft" \| "dashed" \| "text" \| "link"` | No | `'outline'` | Button appearance. Both solid and primary use a filled background. |
| `tone` | `"default" \| "success" \| "warning" \| "danger" \| "info"` | No | danger for variant="danger", otherwise default | Semantic colour for success, warning, danger or information, independent of variant. |
| `size` | `"small" \| "medium" \| "large"` | No | Inherited from the current provider | Overrides the control size inherited from ThemeProvider. |
| `loading` | `boolean` | No | Not loading | Replaces the icon with a spinner and disables clicks while keeping the label. |
| `icon` | `React.ReactNode` | No | — | Icon rendered before the content. |
| `block` | `boolean` | No | Intrinsic width | Makes the button fill the available width. |
| `disabled` | `boolean` | No | — | Prevents user interaction. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `type` | `"submit" \| "reset" \| "button"` | No | `'button'` | Native button behaviour. Set submit explicitly to submit a form. |
| `value` | `string \| number \| readonly string[]` | No | — | Submit button value, used together with name. |
| `autoFocus` | `boolean` | No | — | Requests focus when the control mounts. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `tabIndex` | `number` | No | — | Controls tab order. Use -1 for programmatic focus outside the tab sequence. |
| `title` | `string` | No | — | Native title hint. Also provide a visible label where needed. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-expanded` | `boolean \| "true" \| "false"` | No | — | Reports whether the associated region is expanded. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |
| `aria-pressed` | `boolean \| "true" \| "false" \| "mixed"` | No | — | Reports a toggle button state. Use mixed for a partial state. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `onFocus` | `React.FocusEventHandler<HTMLButtonElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<HTMLButtonElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLButtonElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLButtonElement>` | No | — | Receives the React click event. |
| `ref` | `React.Ref<HTMLButtonElement>` | No | — | Access the underlying element to focus, measure or manage the form field. |

## Notes

- Label actions in words. Use icons and color as additional cues.
- Set tone for meaning and variant for emphasis. Pass disabled to block actions. Use type="submit" for form submission.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
