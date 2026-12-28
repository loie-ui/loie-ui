# AttachmentList · Message attachments

Display file names and sizes in bytes. Update items when handling onRemove.

## Usage

```tsx
import { ThemeProvider, AttachmentList } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <AttachmentList
        items={[
          { id: 'map', name: 'Map.pdf', size: 8192 },
          { id: 'list', name: 'Notes.md', size: 1024 },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly AttachmentItem[]` | Yes | — | Attachment IDs, names, byte counts and optional URLs. |
| `onRemove` | `((id: string) => void)` | No | — | Asks the host to remove the attachment with this ID. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface AttachmentItem {
  id: string
  name: string
  /** File size in bytes. */
  size?: number
  url?: string
}
```

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
