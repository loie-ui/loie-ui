# InputNumber · Number input

Receive a number or null for an empty field.

## Usage

```tsx
import { ThemeProvider, InputNumber } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <InputNumber min={0} defaultValue={12} aria-label="Count" />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `size` | `number \| "small" \| "medium" \| "large"` | No | Inherited from the current provider | Use small, medium or large to override the control size. A number cannot select a size. |
| `invalid` | `boolean` | No | No invalid marker | Marks the field as invalid via aria-invalid. Supply validation logic separately. |
| `value` | `number \| null` | No | Initialized by defaultValue | Controlled number. Pass null to clear the field. |
| `defaultValue` | `number \| null` | No | Empty field | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: number \| null) => void)` | No | — | Receives a number, or null when the field contains no valid number. |
| `disabled` | `boolean` | No | — | Prevents user interaction. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `autoFocus` | `boolean` | No | — | Requests focus when the control mounts. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `tabIndex` | `number` | No | — | Controls tab order. Use -1 for programmatic focus outside the tab sequence. |
| `title` | `string` | No | — | Native title hint. Also provide a visible label where needed. |
| `inputMode` | `"text" \| "none" \| "search" \| "tel" \| "url" \| "email" \| "numeric" \| "decimal"` | No | — | Requests a mobile keyboard layout. Validate the actual value separately. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |
| `onFocus` | `React.FocusEventHandler<HTMLInputElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<HTMLInputElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLInputElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLInputElement>` | No | — | Receives the React click event. |
| `autoComplete` | `React.HTMLInputAutoCompleteAttribute` | No | — | Autofill hint interpreted by the browser. |
| `max` | `string \| number` | No | — | Upper bound in the format of the input type. |
| `min` | `string \| number` | No | — | Lower bound in the format of the input type. |
| `readOnly` | `boolean` | No | — | Keeps the value readable and submittable while preventing edits. |
| `required` | `boolean` | No | — | Requires a valid value when the form is submitted. |
| `step` | `string \| number` | No | — | Allowed increment in the units of the numeric, date or time control. |

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
