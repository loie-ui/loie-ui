# ChoiceGroup · Choice cards

Add icons and descriptions to a single or multiple choice. The value is always an array.

## Usage

```tsx
import { ThemeProvider, ChoiceGroup, Icon } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <ChoiceGroup
        label="View"
        defaultValue={['map']}
        options={[
          {
            label: 'Map',
            value: 'map',
            icon: <Icon name="map" />,
            description: 'Explore nearby places',
          },
          {
            label: 'List',
            value: 'list',
            icon: <Icon name="list" />,
            description: 'Sort by distance',
          },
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
| `multiple` | `boolean` | No | `false` | Allows more than one selection at a time. |
| `value` | `readonly string[]` | No | Initialized by defaultValue | Array of selected values, with at most one entry in single mode. |
| `defaultValue` | `readonly string[]` | No | `[]` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((values: string[]) => void)` | No | — | Receives the updated array of selected values. |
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
