# ConversationList · Conversations

Navigate by stable conversation IDs with optional descriptions and disabled items.

## Usage

```tsx
import { ThemeProvider, ConversationList } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <ConversationList
        defaultValue="lake"
        items={[
          { id: 'lake', title: 'Lake map' },
          { id: 'walk', title: 'Forest trail' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly ChoiceItem[]` | Yes | — | Conversation IDs and their display titles. |
| `value` | `string` | No | Initialized by defaultValue | Controlled ID of the active conversation. |
| `defaultValue` | `string` | No | `''` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((id: string) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |
| `label` | `string` | No | — | Identifies the control or the data it presents. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface ChoiceItem {
  id: string
  title: string
  description?: ReactNode
  icon?: ReactNode
  disabled?: boolean
}
```

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
