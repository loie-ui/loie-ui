# AutoComplete · Autocomplete

Offer native suggestions and accept custom text.

## Usage

```tsx
import { ThemeProvider, AutoComplete } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <AutoComplete
        aria-label="Search"
        options={['Wind', 'Water', 'Winter']}
        placeholder="W"
      />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `options` | `readonly string[]` | Yes | — | Suggested strings for the native datalist. Other input remains possible. |
| `size` | `number \| "small" \| "medium" \| "large"` | No | Inherited from the current provider | Named sizes override the control size. A number sets the native character width on input types that support it. |
| `invalid` | `boolean` | No | No invalid marker | Marks the field as invalid via aria-invalid. Supply validation logic separately. |
| `value` | `string` | No | Initialized by defaultValue | Controlled text. Update it in onChange. |
| `defaultValue` | `string` | No | — | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: string) => void)` | No | — | Receives the full text as it changes. |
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
| `autoComplete` | `React.HTMLInputAutoCompleteAttribute` | No | `'off'` | The component sets this to off and uses options for suggestions. |
| `maxLength` | `number` | No | — | Maximum input length in UTF-16 code units. |
| `minLength` | `number` | No | — | Minimum input length in UTF-16 code units. |
| `pattern` | `string` | No | — | Regular expression matching the entire value for supported input types. |
| `placeholder` | `string` | No | — | Hint for an empty field. Provide a separate label for the control. |
| `readOnly` | `boolean` | No | — | Keeps the value readable and submittable while preventing edits. |
| `required` | `boolean` | No | — | Requires a valid value when the form is submitted. |

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
