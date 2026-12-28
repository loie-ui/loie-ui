# VirtualList · Virtual list

Use fixed-height rows with stable keys and non-interactive content. Only visible and buffered options render. Navigate with arrows, Page Up, Page Down, Home and End. Enter calls onActivate.

## Usage

```tsx
import { ThemeProvider, VirtualList } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <VirtualList
        height={176}
        rowHeight={44}
        items={Array.from({ length: 10000 }, (_, i) => i + 1)}
        itemKey={(id) => id}
        renderItem={(id) => <span>Record {id}</span>}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | Yes | — | Full dataset. Only the visible rows and buffer are mounted. |
| `itemKey` | `(item: T, index: number) => React.Key` | Yes | — | Returns a stable React key so reordered entries keep their identity. |
| `renderItem` | `(item: T, index: number) => React.ReactNode` | Yes | — | Renders a fixed-height, non-interactive row. Handle activation with onActivate. |
| `rowHeight` | `number` | No | `44` | Fixed row height in pixels. Keep virtualized rows at this exact height. |
| `height` | `number` | No | `264` | Viewport height. A number is in CSS pixels. |
| `overscan` | `number` | No | `4` | Extra rows rendered outside the viewport. Larger values mount more elements. |
| `onActivate` | `((item: T, index: number) => void)` | No | — | Receives the item and index activated by click or Enter. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `size` | `ComponentSize` | No | Inherited from the current provider | Overrides the control size inherited from ThemeProvider. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type ComponentSize = 'small' | 'medium' | 'large'
```

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
