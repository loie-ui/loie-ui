# ShowChoices · Show choices

Single choices submit immediately. Confirm multiple selections together. Set allowOther for free text. Throw, reject or return false from onSubmit to keep the draft for retry. In controlled mode confirm with submitted. Return the pending promise to keep choices locked. Five seconds after the handler settles without confirmation, the user may explicitly choose again. Cancel the previous request or ignore stale results in onReselect and on question changes. For approvals set allowReselect={false} and check the outcome first.

## Usage

```tsx
import { ThemeProvider, ShowChoices, Icon } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <ShowChoices
        question="What should I include in your itinerary?"
        multiple
        max={2}
        allowOther
        options={[
          { label: 'Nature', value: 'nature', icon: <Icon name="leaf" /> },
          { label: 'Art', value: 'art', icon: <Icon name="palette" /> },
          { label: 'Food', value: 'food', icon: <Icon name="heart" /> },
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
| `question` | `React.ReactNode` | Yes | — | Question shown above the available answers. |
| `options` | `readonly ChoiceOption[]` | Yes | — | Choices and visible labels. Give each choice a stable value. |
| `busy` | `boolean` | No | `false` | Set while the host retries an answer outside this card. Locks input until released. Only submitted confirms the result. |
| `multiple` | `boolean` | No | `false` | Allows more than one selection at a time. |
| `allowOther` | `boolean` | No | `false` | Offers a free-text answer. Avoid a value equal to an existing option ID. |
| `otherPlaceholder` | `string` | No | Other, please specify | Placeholder for a custom answer. |
| `submitLabel` | `React.ReactNode` | No | Confirm selection | Label of the multiple-choice submit button. |
| `submitted` | `boolean` | No | Initialized by defaultSubmitted | Controls whether the answer was recorded. Omit to let the component record success. |
| `defaultSubmitted` | `boolean` | No | `false` | Initial answered state when submitted is omitted. |
| `onSubmittedChange` | `((submitted: boolean) => void)` | No | — | Notifies the parent after the submit handler accepts an answer. |
| `allowReselect` | `boolean` | No | `true` | Offer another attempt after the handler has settled without confirmation for five seconds. |
| `onReselect` | `(() => void)` | No | — | Invalidate the host's pending reply when the user explicitly reopens an unconfirmed question. |
| `onSubmit` | `((values: string[]) => void \| boolean \| Promise<void \| boolean>)` | No | — | Reject, throw or return false when the answer was not accepted. The draft is kept and the question can be answered again. |
| `value` | `readonly string[]` | No | Initialized by defaultValue | Array of selected values, with at most one entry in single mode. |
| `defaultValue` | `readonly string[]` | No | `[]` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((values: string[]) => void)` | No | — | Receives the updated array of selected values. |
| `max` | `number` | No | No cap in multiple mode | Cap for multiple selections. Single mode allows one. |
| `required` | `boolean` | No | `true` | Requires a valid value when the form is submitted. |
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

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
