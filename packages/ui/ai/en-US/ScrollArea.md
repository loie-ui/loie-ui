# ScrollArea · Scroll area

Set a height to reveal shadows at edges with more content. The region supports keyboard focus and native scrolling.

## Usage

```tsx
import { ThemeProvider, ScrollArea } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <ScrollArea height={124} aria-label="Notes">
        {Array.from({ length: 12 }, (_, i) => (
          <p key={i}>Field note {i + 1}</p>
        ))}
      </ScrollArea>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `children` | `React.ReactNode` | Yes | — | Content rendered inside the component. |
| `height` | `Property.Height<string \| number>` | No | `240` | Viewport height. A number is in CSS pixels. |
| `onScroll` | `React.UIEventHandler<HTMLDivElement>` | No | — | Receives scroll updates. Throttle expensive work. |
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

- Check wrapping with long labels and narrow screens. Avoid fixed content heights.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
