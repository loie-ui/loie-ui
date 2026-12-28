# Timeline · Timeline

Show an ordered sequence of events with optional icons, labels and reversal.

## Usage

```tsx
import { ThemeProvider, Timeline } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Timeline
        items={[
          { label: '08:00', children: 'Start' },
          { label: '10:30', children: 'Summit' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly TimelineItem[]` | Yes | — | Timeline entries in event order. |
| `reverse` | `boolean` | No | Original order | Displays the timeline in reverse order. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface TimelineItem {
  id?: string
  label?: ReactNode
  children: ReactNode
  icon?: ReactNode
}
```

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
