# Input · Input

Pass native input attributes and read event.target.value.

## Usage

```tsx
import { ThemeProvider, Input } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Input aria-label="Title" placeholder="Title" />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `size` | `number \| "small" \| "medium" \| "large"` | No | Inherited from the current provider | Named sizes override the control size. A number sets the native character width on input types that support it. |
| `invalid` | `boolean` | No | No invalid marker | Marks the field as invalid via aria-invalid. Supply validation logic separately. |
| `disabled` | `boolean` | No | — | Prevents user interaction. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `type` | `React.HTMLInputTypeAttribute` | No | — | Native input type controlling input UI and validation. |
| `value` | `string \| number \| readonly string[]` | No | Initialized by defaultValue | Controlled value. Store the next value from onChange and pass it back. |
| `defaultChecked` | `boolean` | No | — | Initial checked state when uncontrolled. |
| `defaultValue` | `string \| number \| readonly string[]` | No | — | Initial uncontrolled value. Use either defaultValue or value. |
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
| `onChange` | `React.ChangeEventHandler<HTMLInputElement, HTMLInputElement>` | No | — | React change event. Read text from event.currentTarget.value. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLInputElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLInputElement>` | No | — | Receives the React click event. |
| `autoComplete` | `React.HTMLInputAutoCompleteAttribute` | No | — | Autofill hint interpreted by the browser. |
| `checked` | `boolean` | No | Initialized by defaultChecked | Controlled checked state. Use instead of defaultChecked. |
| `max` | `string \| number` | No | — | Upper bound in the format of the input type. |
| `maxLength` | `number` | No | — | Maximum input length in UTF-16 code units. |
| `min` | `string \| number` | No | — | Lower bound in the format of the input type. |
| `minLength` | `number` | No | — | Minimum input length in UTF-16 code units. |
| `multiple` | `boolean` | No | — | Allows multiple values for supported native input types. |
| `pattern` | `string` | No | — | Regular expression matching the entire value for supported input types. |
| `placeholder` | `string` | No | — | Hint for an empty field. Provide a separate label for the control. |
| `readOnly` | `boolean` | No | — | Keeps the value readable and submittable while preventing edits. |
| `required` | `boolean` | No | — | Requires a valid value when the form is submitted. |
| `step` | `string \| number` | No | — | Allowed increment in the units of the numeric, date or time control. |
| `ref` | `React.Ref<HTMLInputElement>` | No | — | Access the underlying element to focus, measure or manage the form field. |

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
