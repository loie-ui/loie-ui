# Rate · Rating

Select a star with radio semantics. Five levels by default.

## Usage

```tsx
import { ThemeProvider, Rate } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Rate defaultValue={4} />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `value` | `number` | No | Initialized by defaultValue | Controlled rating. Zero indicates no rating. |
| `defaultValue` | `number` | No | `0` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: number) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `name` | `string` | No | Generated group name | Field name used when submitting a form. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `required` | `boolean` | No | Optional input | Requires a valid value when the form is submitted. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `max` | `number` | No | `5` | Maximum rating. Displays 1 to 50 options. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
