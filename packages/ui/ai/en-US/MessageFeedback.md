# MessageFeedback · Response feedback

Choose one reaction or press the selected action again to clear the vote.

## Usage

```tsx
import { ThemeProvider, MessageFeedback } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <MessageFeedback onChange={(value) => console.log(value)} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `value` | `FeedbackValue` | No | Initialized by defaultValue | Current feedback. Null indicates no rating. |
| `defaultValue` | `FeedbackValue` | No | `null` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: FeedbackValue) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type FeedbackValue = 'up' | 'down' | null
```

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
