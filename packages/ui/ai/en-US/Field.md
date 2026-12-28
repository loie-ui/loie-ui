# Field · Field

Associate a label, hint or error with one input.

## Usage

```tsx
import { ThemeProvider, Field, Input } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Field label="Email" hint="Work address" required>
        <Input type="email" name="email" />
      </Field>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `label` | `React.ReactNode` | Yes | — | Identifies the control or the data it presents. |
| `children` | `React.ReactElement<Compound, string \| React.JSXElementConstructor<any>>` | Yes | — | One form control that receives the label, description and error state. |
| `error` | `React.ReactNode` | No | — | Validation message linked to the field control. |
| `hint` | `React.ReactNode` | No | — | Help text associated with the input. |
| `required` | `boolean` | No | Child control’s required prop | Shows the required indicator and passes required to the child. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type Compound = Pick<
  AriaAttributes,
  'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'aria-invalid'
> & {
  id?: string
  name?: string
  form?: string
  disabled?: boolean
  required?: boolean
  className?: string
}
```

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
