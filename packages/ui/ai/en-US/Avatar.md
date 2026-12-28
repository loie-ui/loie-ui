# Avatar · Avatar

Show custom content or initials when an image is missing.

## Usage

```tsx
import { ThemeProvider, Avatar } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Avatar name="Robin Lake" size={56} />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `src` | `string` | No | — | Image URL. The fallback is shown on load failure. |
| `name` | `string` | No | — | Display name used to derive initials when there is no image. |
| `size` | `number` | No | `40` | Display size in CSS pixels. |
| `shape` | `"circle" \| "square"` | No | `'circle'` | Avatar outline. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
