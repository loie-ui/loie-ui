# Modal · Modal

Ask for a decision and optionally await a save operation.

## Usage

```tsx
import { ThemeProvider, Modal } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Modal title="Save changes?" trigger="Save journal">
        The new version replaces your draft.
      </Modal>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | Yes | — | Heading displayed for this section. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `footer` | `React.ReactNode` | No | Cancel and OK buttons | Custom action area. Pass null to hide the default buttons. |
| `trigger` | `string` | No | — | Button content used to open the panel. |
| `width` | `Property.Width<string \| number>` | No | 480 px within viewport limits | Content width. A number is in CSS pixels. |
| `onCancel` | `(() => void)` | No | — | Called when the user cancels. |
| `onOk` | `(() => void \| boolean \| Promise<boolean \| void>)` | No | — | Runs on confirmation. Return false to stay open. A rejected promise allows another attempt. |
| `okText` | `React.ReactNode` | No | OK | Label of the confirm button. |
| `cancelText` | `React.ReactNode` | No | Cancel | Label of the cancel button. |
| `maskClosable` | `boolean` | No | `true` | Allows a click on the backdrop to dismiss the dialog. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `open` | `boolean` | No | Initialized by defaultOpen | Controlled visibility. Handle visibility requests in onOpenChange. |
| `defaultOpen` | `boolean` | No | `false` | Initial visibility when uncontrolled. |
| `onOpenChange` | `((open: boolean) => void)` | No | — | Receives visibility requests. Update open in the parent when controlled. |

## Notes

- Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.
- For a controlled dialog, bind open and onOpenChange={setOpen}. If filtering removes the trigger, restore focus to a persistent search field or list after closing.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
