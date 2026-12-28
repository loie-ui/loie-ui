# Form · Form

Name the inputs. onFinish receives FormData after native validation.

## Usage

```tsx
import { ThemeProvider, Form, Field, Input, Button } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Form onFinish={(data) => console.log(data.get('title'))}>
        <Field label="Title" required>
          <Input name="title" />
        </Field>
        <Button type="submit" variant="primary">
          Save
        </Button>
      </Form>
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `onFinish` | `((data: FormData) => void)` | No | — | Receives FormData on an uncancelled submit and prevents native navigation. |
| `action` | `string \| ((formData: FormData) => void \| Promise<void>)` | No | — | Destination for native form submission. |
| `method` | `string` | No | — | HTTP method for native form submission. |
| `name` | `string` | No | — | Field name used when submitting a form. |
| `noValidate` | `boolean` | No | — | Skips native constraint validation on submit. |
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
| `onFocus` | `React.FocusEventHandler<HTMLFormElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<HTMLFormElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onReset` | `React.ReactEventHandler<HTMLFormElement>` | No | — | Form reset event. Prevent the default action to keep current values. |
| `onSubmit` | `React.SubmitEventHandler<HTMLFormElement>` | No | — | Receives the React form event. Calling preventDefault skips onFinish. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLFormElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLFormElement>` | No | — | Receives the React click event. |

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
