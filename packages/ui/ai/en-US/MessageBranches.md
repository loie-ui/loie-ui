# MessageBranches · Message versions

Use arrow keys or buttons to switch versions. onRegenerate receives the active ID. Generate new content in your app and append it to items.

## Usage

```tsx
import { ThemeProvider, MessageBranches } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <MessageBranches
        items={[
          { id: 'walk', children: 'Follow the shaded lane to the library.' },
          { id: 'tram', children: 'Take tram 3 and get off at the library.' },
        ]}
        onRegenerate={(id) => console.log('Generate from', id)}
      />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly TranscriptItem[]` | Yes | — | Alternative replies to one question, each with a distinct ID and content. |
| `busy` | `boolean` | No | No external busy state | Marks an operation as in progress to prevent duplicate actions. |
| `onRegenerate` | `((id: string) => Operation)` | No | — | Request an alternative for the visible branch. The host supplies the updated items. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `value` | `string` | No | Initialized by defaultValue | Current branch ID. An unmatched value displays the first version. |
| `defaultValue` | `string` | No | First branch | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: string) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |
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
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
