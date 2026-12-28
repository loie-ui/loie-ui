# Sender · Message composer

Use submitOn for Enter, Ctrl / Cmd + Enter, or button-only submission. autoSize bounds the visible rows. IME composition and key repeat never send. The host clears a controlled draft.

## Usage

```tsx
import { ThemeProvider, Sender } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Sender
        autoSize={{ minRows: 1, maxRows: 5 }}
        maxLength={500}
        onSend={(message) => console.log(message)}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `value` | `string` | No | Initialized by defaultValue | Draft owned by the parent. Clear it in the parent after onSend. |
| `defaultValue` | `string` | No | `''` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: string) => void)` | No | — | Receives the full text as it changes. |
| `onSend` | `((message: string) => void)` | No | — | Invoked once for a non-empty message. Uncontrolled fields clear after submission. |
| `busy` | `boolean` | No | No external busy state | Marks an operation as in progress to prevent duplicate actions. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `onStop` | `(() => void)` | No | — | Requests stopping generation. Abort the underlying connection here. |
| `placeholder` | `string` | No | Write a message… | Hint for an empty field. Provide a separate label for the control. |
| `label` | `string` | No | Message | Identifies the control or the data it presents. |
| `maxLength` | `number` | No | — | Maximum input length in UTF-16 code units. |
| `submitOn` | `"button" \| "enter" \| "mod-enter"` | No | `'enter'` | Plain Enter, Ctrl/Cmd+Enter, or the send button only. |
| `autoSize` | `boolean \| { minRows?: number; maxRows?: number; }` | No | `false` | Grows with the message. True uses 1–6 rows. Configure minRows and maxRows to change the bounds. |
| `actions` | `React.ReactNode` | No | — | Controls in the action area. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.
- [useChatStream](./useChatStream.md) · [Ticket example](../examples/copilot.tsx)
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
