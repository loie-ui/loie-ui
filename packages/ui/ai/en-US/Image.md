# Image · Image

Lazy loading, fallback content and a native preview dialog. Supply meaningful alt text.

## Usage

```tsx
import { ThemeProvider, Image } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Image
        src="./art/lyre.svg"
        alt="Abstract color study"
        fallback="Abstract color study"
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `src` | `string` | Yes | — | Image URL. The fallback is shown on load failure. |
| `alt` | `string` | Yes | — | Image alternative. Pass an empty string for a purely decorative image. |
| `preview` | `boolean` | No | `true` | Lets a thumbnail open an enlarged preview. |
| `fallback` | `React.ReactNode` | No | Image unavailable | Content shown when the image is unavailable. |
| `loading` | `"lazy" \| "eager"` | No | `'lazy'` | Loading strategy passed to the image element. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.
- Replace the relative image URL with a local project asset.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
