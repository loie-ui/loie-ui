# AttributeSelect · Attribute select

Compose an attribute, operator and values. Switching attributes discards stale selections.

## Usage

```tsx
import { ThemeProvider, AttributeSelect } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <AttributeSelect
        fields={[
          {
            value: 'stage',
            label: 'Stage',
            options: [
              { value: 'prod', label: 'Production' },
              { value: 'test', label: 'Test' },
            ],
          },
          {
            value: 'region',
            label: 'Region',
            options: [
              { value: 'east', label: 'East' },
              { value: 'west', label: 'West' },
            ],
          },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `fields` | `readonly Attribute[]` | Yes | — | Filter fields with their options. Changing the field clears previous values. |
| `value` | `AttributeValue` | No | Initialized by defaultValue | Controlled field, operator and selected values. |
| `defaultValue` | `AttributeValue` | No | First enabled field, is, no values | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: AttributeValue) => void)` | No | — | Receives the full condition. Switching fields clears the previous values. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type Attribute = {
  value: string
  label: string
  options: readonly TreeOption[]
  disabled?: boolean
}

interface TreeOption extends Option {
  children?: readonly TreeOption[]
  group?: string
  keywords?: string[]
  description?: string
}

type Option = { label: string; value: string; disabled?: boolean }

type AttributeValue = { field: string; operator: 'is' | 'not'; values: string[] }
```

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
