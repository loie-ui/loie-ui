# Collapse · Collapse

Toggle panels by heading. Enable accordion for a single open section.

## Usage

```tsx
import { ThemeProvider, Collapse } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Collapse
        accordion
        defaultActiveKeys={['a']}
        items={[
          { id: 'a', label: 'Walk', children: '20 minutes' },
          { id: 'b', label: 'Cycle', children: '7 minutes' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly CollapseItem[]` | Yes | — | Panel headings and collapsible content identified by panel ID. |
| `activeKeys` | `string[]` | No | Initialized by defaultActiveKeys | Controlled list of open panel IDs. |
| `defaultActiveKeys` | `string[]` | No | `[]` | Initially open panel IDs when uncontrolled. |
| `onChange` | `((ids: string[]) => void)` | No | — | Receives all expanded panel IDs. |
| `accordion` | `boolean` | No | Multiple panels may open | Closes other panels when a new panel opens. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface CollapseItem {
  id: string
  label: ReactNode
  children: ReactNode
  disabled?: boolean
}
```

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
