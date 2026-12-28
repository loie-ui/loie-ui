# Radio · Radio

Radios with a shared name are mutually exclusive and emit native change events.

## Usage

```tsx
import { ThemeProvider, Space, Radio } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Space>
        <Radio name="pace" value="slow" defaultChecked>
          Slow
        </Radio>
        <Radio name="pace" value="fast">
          Fast
        </Radio>
      </Space>
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `size` | `ComponentSize` | No | Inherited from the current provider | Overrides the control size inherited from ThemeProvider. |
| `disabled` | `boolean` | No | — | Prevents user interaction. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `value` | `string \| number \| readonly string[]` | No | — | Form value when checked. Control the selection with checked. |
| `defaultChecked` | `boolean` | No | — | Initial checked state when uncontrolled. |
| `autoFocus` | `boolean` | No | — | Requests focus when the control mounts. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `tabIndex` | `number` | No | — | Controls tab order. Use -1 for programmatic focus outside the tab sequence. |
| `title` | `string` | No | — | Native title hint. Also provide a visible label where needed. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `onFocus` | `React.FocusEventHandler<HTMLInputElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<HTMLInputElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onChange` | `React.ChangeEventHandler<HTMLInputElement, HTMLInputElement>` | No | — | React change event. Read event.currentTarget.checked for the selection. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLInputElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLInputElement>` | No | — | Receives the React click event. |
| `checked` | `boolean` | No | Initialized by defaultChecked | Controlled checked state. Use instead of defaultChecked. |
| `required` | `boolean` | No | — | Requires a valid value when the form is submitted. |
| `ref` | `React.Ref<HTMLInputElement>` | No | — | Access the underlying element to focus, measure or manage the form field. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type ComponentSize = 'small' | 'medium' | 'large'
```

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
