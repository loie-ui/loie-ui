# TextArea · Text area

Use rows and maxLength for longer text.

## Usage

```tsx
import { ThemeProvider, TextArea } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <TextArea rows={3} aria-label="Notes" placeholder="Notes" />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `autoComplete` | `string` | No | — | Autofill hint interpreted by the browser. |
| `disabled` | `boolean` | No | — | Prevents user interaction. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `maxLength` | `number` | No | — | Maximum input length in UTF-16 code units. |
| `minLength` | `number` | No | — | Minimum input length in UTF-16 code units. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `placeholder` | `string` | No | — | Hint for an empty field. Provide a separate label for the control. |
| `readOnly` | `boolean` | No | — | Keeps the value readable and submittable while preventing edits. |
| `required` | `boolean` | No | — | Requires a valid value when the form is submitted. |
| `rows` | `number` | No | `4` | Number of visible lines in the text area. |
| `value` | `string \| number \| readonly string[]` | No | Initialized by defaultValue | Controlled value. Store the next value from onChange and pass it back. |
| `onChange` | `React.ChangeEventHandler<HTMLTextAreaElement, HTMLTextAreaElement>` | No | — | React change event. Read text from event.currentTarget.value. |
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
| `onFocus` | `React.FocusEventHandler<HTMLTextAreaElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<HTMLTextAreaElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLTextAreaElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLTextAreaElement>` | No | — | Receives the React click event. |
| `ref` | `React.Ref<HTMLTextAreaElement>` | No | — | Access the underlying element to focus, measure or manage the form field. |

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
