# ChatBubble · Chat bubble

Distinguish assistant and user messages. Set streaming until a reply is complete and put actions in footer.

## Usage

```tsx
import { ThemeProvider, ChatBubble } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <ChatBubble role="assistant" name="Sol">
        The archive opens at nine.
      </ChatBubble>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `children` | `React.ReactNode` | Yes | — | Content rendered inside the component. |
| `role` | `"assistant" \| "user"` | No | `'assistant'` | Conversation role used for message placement and styling. |
| `name` | `React.ReactNode` | No | Assistant or You according to role | Display name of the message author. |
| `avatar` | `React.ReactNode` | No | Seal for assistant. Pass null to hide | Avatar displayed beside the message. |
| `footer` | `React.ReactNode` | No | — | Actions or notes below the main content. |
| `streaming` | `boolean` | No | No streaming caret | Marks an in-progress reply. Supply cumulative content from the host. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
