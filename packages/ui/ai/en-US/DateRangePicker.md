# DateRangePicker · Date range

Pass start and end dates. Each input constrains the other.

## Usage

```tsx
import { ThemeProvider, DateRangePicker } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <DateRangePicker defaultValue={['2026-06-12', '2026-06-18']} />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `value` | `[string, string]` | No | Initialized by defaultValue | Start and end dates, each a YYYY-MM-DD string or an empty string. |
| `defaultValue` | `[string, string]` | No | `['', '']` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: [string, string]) => void)` | No | — | Receives both dates when either endpoint changes. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `required` | `boolean` | No | Optional input | Requires a valid value when the form is submitted. |
| `name` | `string \| readonly [string, string]` | No | — | Supply two field names or use one for both endpoints and read it with FormData.getAll. |
| `min` | `string` | No | — | Lower bound in the format of the input type. |
| `max` | `string` | No | — | Upper bound in the format of the input type. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
