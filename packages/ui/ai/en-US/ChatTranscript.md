# ChatTranscript · Chat transcript

Keep stable IDs in chronological order. Scroll up to pause. Appended messages count once, even when streamed. Set historyPageSize to reveal local history in pages before calling onLoadOlder.

## Usage

```tsx
import { ThemeProvider, ChatTranscript, ChatBubble } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <ChatTranscript
        height={190}
        showScrollHint
        historyPageSize={3}
        items={[
          {
            id: '1',
            children: <ChatBubble role="user">When is the reading room open?</ChatBubble>,
          },
          {
            id: '2',
            children: (
              <ChatBubble role="assistant">On weekends it opens at 9 AM.</ChatBubble>
            ),
          },
          {
            id: '3',
            children: <ChatBubble role="user">Can I reserve a seat?</ChatBubble>,
          },
          {
            id: '4',
            children: (
              <ChatBubble role="assistant">Yes, up to one week in advance.</ChatBubble>
            ),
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
| `items` | `readonly TranscriptItem[]` | Yes | — | Messages with stable IDs and children. Reuse the ID for deltas and prepend older messages. |
| `height` | `Property.Height<string \| number>` | No | `360` | Viewport height. A number is in CSS pixels. |
| `followThreshold` | `number` | No | `28` | Distance in pixels from the bottom that resumes automatic following. |
| `historyPageSize` | `number` | No | All supplied messages | Initially mount only the last N messages. Reveal local history before loading remote history. |
| `showScrollHint` | `boolean` | No | `false` | Offer a previous-screen action when content extends above the viewport. |
| `onFollowChange` | `((following: boolean) => void)` | No | — | Fires only when automatic following changes, not for each scroll event. |
| `hasMore` | `boolean` | No | `true` | Indicates that the host has earlier messages to load. |
| `loading` | `boolean` | No | `false` | Marks a history request in progress to prevent duplicate loads. |
| `onLoadOlder` | `(() => Operation)` | No | — | Requests earlier messages. Prepend them without changing IDs of existing messages. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface TranscriptItem {
  /** Unique stable key; preserve existing IDs when loading older messages. */
  id: string
  children: ReactNode
}

type Operation = void | Promise<void>
```

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.
- [useChatStream](./useChatStream.md) · [Ticket example](../examples/copilot.tsx)
- Key the transcript by conversation ID and reuse message IDs while streaming. historyPageSize limits the initial rows and reveals older pages. It keeps mounted rows. Bound retained history in long-running apps.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
