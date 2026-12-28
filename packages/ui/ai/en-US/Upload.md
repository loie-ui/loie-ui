# Upload · File selection

Files stay local until your code sends them. One file above maxSize in bytes refuses the whole selection, and the control names the file and the limit. The accept hint only affects the system dialog, so check types and contents yourself.

## Usage

```tsx
import { ThemeProvider, Upload } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Upload multiple accept="image/*" maxSize={5000000} />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `required` | `boolean` | No | Optional input | Requires a valid value when the form is submitted. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `accept` | `string` | No | — | File picker hint. Validate the actual file contents in the app and on the server. |
| `multiple` | `boolean` | No | Single selection | Allows selecting several files at once. The size limit still applies to the entire selection. |
| `onChange` | `((files: File[]) => void)` | No | — | Receives the selected files. An oversized file clears the prior selection and returns an empty array. |
| `children` | `React.ReactNode` | No | Choose files | Content rendered inside the component. |
| `maxSize` | `number` | No | No control-level size limit | Largest size of one file in bytes. A larger file refuses the whole selection and says so. |
| `onReject` | `((f: File) => void)` | No | — | Called for each file above maxSize. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
