# Popconfirm · Popconfirm

Request confirmation next to the action.

## Usage

```tsx
import { ThemeProvider, Popconfirm } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Popconfirm title="Remove bookmark?" okText="Remove">
        Remove
      </Popconfirm>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | Yes | — | Heading displayed for this section. |
| `children` | `string \| React.ReactElement<AnchorProps, string \| React.JSXElementConstructor<any>>` | Yes | — | Trigger text or one focusable React element that accepts interaction events. |
| `description` | `React.ReactNode` | No | — | Supporting detail for the heading or message. |
| `onConfirm` | `(() => void)` | No | — | Runs on confirmation. The host performs the business action. |
| `onCancel` | `(() => void)` | No | — | Called when the user cancels. |
| `okText` | `React.ReactNode` | No | OK | Label of the confirm button. |
| `cancelText` | `React.ReactNode` | No | Cancel | Label of the cancel button. |
| `open` | `boolean` | No | Initialized by defaultOpen | Controlled visibility. Handle visibility requests in onOpenChange. |
| `defaultOpen` | `boolean` | No | `false` | Initial visibility when uncontrolled. |
| `onOpenChange` | `((open: boolean) => void)` | No | — | Receives visibility requests. Update open in the parent when controlled. |
| `placement` | `"left" \| "right" \| "top" \| "bottom"` | No | `'top'` | Preferred position relative to the trigger. |

## Notes

- Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
