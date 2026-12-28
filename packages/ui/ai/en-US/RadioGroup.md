# RadioGroup · Radio group

Select one value with native arrow-key navigation.

## Usage

```tsx
import { ThemeProvider, RadioGroup } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <RadioGroup
        aria-label="Location"
        defaultValue="b"
        options={[
          { label: 'Meadow', value: 'a' },
          { label: 'Forest', value: 'b' },
          { label: 'Coast', value: 'c' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `options` | `readonly Option[]` | Yes | — | Choices and visible labels. Give each choice a stable value. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `name` | `string` | No | Generated group name | Field name used when submitting a form. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `required` | `boolean` | No | Optional input | Requires a valid value when the form is submitted. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `value` | `string` | No | Initialized by defaultValue | Controlled selection matched against option values. |
| `defaultValue` | `string` | No | No selection | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: string) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type Option = { label: string; value: string; disabled?: boolean }
```

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
