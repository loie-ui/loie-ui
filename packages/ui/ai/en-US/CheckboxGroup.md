# CheckboxGroup · Checkbox group

Bind an array of values. Select all skips disabled items and observes the limit.

## Usage

```tsx
import { ThemeProvider, CheckboxGroup } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <CheckboxGroup
        label="Topics"
        name="topics"
        showSelectAll
        defaultValue={['trails']}
        options={[
          { label: 'Trails', value: 'trails' },
          { label: 'Museums', value: 'museums' },
          { label: 'Food', value: 'food' },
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
| `options` | `readonly ChoiceOption[]` | Yes | — | Choices and visible labels. Give each choice a stable value. |
| `label` | `React.ReactNode` | No | — | Identifies the control or the data it presents. |
| `showSelectAll` | `boolean` | No | `false` | Adds a select-all control that skips disabled choices and respects the cap. |
| `value` | `readonly string[]` | No | Initialized by defaultValue | Controlled list of selected values. Removing one preserves the rest. |
| `defaultValue` | `readonly string[]` | No | `[]` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((values: string[]) => void)` | No | — | Receives the selected values. With name each value is a separate form entry. |
| `max` | `number` | No | No cap in multiple mode | Cap for multiple selections. Single mode allows one. |
| `required` | `boolean` | No | Optional input | Requires a valid value when the form is submitted. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `size` | `ComponentSize` | No | Inherited from the current provider | Overrides the control size inherited from ThemeProvider. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface ChoiceOption extends Option {
  icon?: ReactNode
  description?: string
}

type Option = { label: string; value: string; disabled?: boolean }

type ComponentSize = 'small' | 'medium' | 'large'
```

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
