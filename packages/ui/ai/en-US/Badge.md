# Badge · Badge

Show a count or a dot alone or anchored to a child.

## Usage

```tsx
import { ThemeProvider, Badge, Avatar } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Badge count={108}>
        <Avatar name="Robin Lake" />
      </Badge>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `count` | `number` | No | `0` | Count displayed on the badge. |
| `overflowCount` | `number` | No | `99` | Larger counts display this limit followed by a plus sign. |
| `showZero` | `boolean` | No | `false` | Keeps the badge visible when the count is zero. |
| `dot` | `boolean` | No | `false` | Shows a dot in place of the numeric count. |
| `label` | `string` | No | Count or “New activity” | Identifies the control or the data it presents. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
