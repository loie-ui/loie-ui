# CollectibleCard · Collectible

Show an item image, description and rarity. Persist favorite changes with onBookmark.

## Usage

```tsx
import { ThemeProvider, CollectibleCard } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <CollectibleCard
        title="First light"
        rarity={5}
        description="A memento from the east ridge."
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | Yes | — | Heading displayed for this section. |
| `description` | `React.ReactNode` | No | — | Supporting detail for the heading or message. |
| `image` | `string` | No | — | Cover image URL for the collectible. |
| `imageAlt` | `string` | No | `''` | Text alternative for the cover. |
| `rarity` | `Rarity` | No | — | Rarity tier of the collectible. |
| `bookmarked` | `boolean` | No | Initialized by defaultBookmarked | Controls whether the item is bookmarked. |
| `defaultBookmarked` | `boolean` | No | `false` | Initial bookmark state when bookmarked is omitted. |
| `onBookmark` | `((bookmarked: boolean) => void)` | No | — | Receives the requested bookmark state. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type Rarity = 1 | 2 | 3 | 4 | 5
```

## Notes

- Keep business state in your app. Use artwork that you may redistribute.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
