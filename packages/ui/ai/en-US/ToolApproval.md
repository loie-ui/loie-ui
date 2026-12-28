# ToolApproval · Tool approval

Use a unique id and pass result={null} until the server supplies a decision with that id. A resolved onDecision only marks submission. Rejected promises allow retry. Without result the card only says that the choice was recorded, never that it was approved. Keep pending and reason in the host when switching tickets. The server owns authorization, idempotency and execution.

## Usage

```tsx
import { ThemeProvider, ToolApproval } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <ToolApproval
        id="plan-42"
        title="Add route to calendar?"
        result={null}
        description="Preview only. Submission waits for server confirmation. The server authorizes and executes the tool."
        onDecision={() => Promise.resolve()}
      />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | Yes | — | Unique invocation ID. Use a new ID for every request. |
| `title` | `React.ReactNode` | Yes | — | Heading displayed for this section. |
| `description` | `React.ReactNode` | No | — | Supporting detail for the heading or message. |
| `result` | `ApprovalDecision \| null` | No | Local choice only | Pass null while waiting for an authoritative decision. A matching result is the only source of a confirmed verdict. Omit for local echo only. |
| `pending` | `boolean` | No | `false` | Keep an already submitted request locked across navigation and remounts. |
| `reason` | `string` | No | Local empty reason | Keep the reason in the host when switching conversations. |
| `onReasonChange` | `((reason: string) => void)` | No | — | Receives the current text as the reason changes. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `onDecision` | `((result: ApprovalDecision) => Operation)` | No | — | Submit a proposed decision. The server must authorize, deduplicate and execute the tool. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface ApprovalDecision {
  id: string
  decision: 'approved' | 'rejected'
  reason: string
}

type Operation = void | Promise<void>
```

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.
- [useChatStream](./useChatStream.md) · [Ticket example](../examples/copilot.tsx)

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
