# List · List

Render arbitrary items. Provide stable itemKey values when reordering.

## Usage

```tsx
import { ThemeProvider, List } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <List
        ordered
        items={['Meadow', 'Coast', 'Summit']}
        itemKey={(item) => item}
        renderItem={(item) => item}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | Yes | — | Source entries passed to renderItem. |
| `renderItem` | `(item: T, index: number) => React.ReactNode` | Yes | — | Renders a row from its item and index. |
| `itemKey` | `((item: T, index: number) => React.Key)` | No | Array index | Returns a stable React key so reordered entries keep their identity. |
| `empty` | `React.ReactNode` | No | Built-in empty state | Content displayed when the list is empty. |
| `ordered` | `boolean` | No | `false` | Uses a numbered, ordered list. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
