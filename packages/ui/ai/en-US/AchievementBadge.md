# AchievementBadge · Achievement

Communicate achievement status with both a medal and a text label.

## Usage

```tsx
import { ThemeProvider, AchievementBadge } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <AchievementBadge title="Wayfinder" description="Visit all five gates." unlocked />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | Yes | — | Heading displayed for this section. |
| `description` | `React.ReactNode` | No | — | Supporting detail for the heading or message. |
| `unlocked` | `boolean` | No | `false` | Shows the achievement as unlocked. |
| `icon` | `React.ReactNode` | No | — | Icon rendered before the content. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

## Notes

- Keep business state in your app. Use artwork that you may redistribute.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
