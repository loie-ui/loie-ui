# Mentions · Mentions

Type @, navigate with arrows, press Enter to insert or Escape to dismiss. onChange receives the full text and onMention receives the chosen option.

## Usage

```tsx
import { ThemeProvider, Mentions } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Mentions
        options={[
          { label: 'Mira', value: 'mira' },
          { label: 'Robin', value: 'robin' },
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
| `options` | `readonly Option[]` | Yes | — | Mention candidates matched after typing @. |
| `onMention` | `((option: Option) => void)` | No | — | Receives the chosen option when a mention is inserted. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `placeholder` | `string` | No | Type @ to mention someone | Hint for an empty field. Provide a separate label for the control. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `required` | `boolean` | No | Optional input | Requires a valid value when the form is submitted. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `size` | `ComponentSize` | No | Inherited from the current provider | Overrides the control size inherited from ThemeProvider. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `value` | `string` | No | Initialized by defaultValue | Controlled text. Update it in onChange. |
| `defaultValue` | `string` | No | `''` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: string) => void)` | No | — | Receives the full text as it changes. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type Option = { label: string; value: string; disabled?: boolean }

type ComponentSize = 'small' | 'medium' | 'large'
```

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
