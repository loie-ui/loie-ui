# ToolCall · Tool activity

Show an operation, its status and output. A retry is offered only on failure when onRetry is supplied.

## Usage

```tsx
import { ThemeProvider, ToolCall } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <ToolCall name="search.notes" status="success" defaultOpen>
        5 results
      </ToolCall>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | Yes | — | Tool name displayed to the reader. |
| `status` | `ToolStatus` | Yes | — | Execution status supplied by the host. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `onRetry` | `(() => void)` | No | — | Asks the host to retry the operation. |
| `defaultOpen` | `boolean` | No | Initially closed | Initial visibility when uncontrolled. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type ToolStatus = 'pending' | 'success' | 'error'
```

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.
- [useChatStream](./useChatStream.md) · [Ticket example](../examples/copilot.tsx)

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
