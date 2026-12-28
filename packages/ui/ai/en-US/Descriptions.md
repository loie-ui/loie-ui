# Descriptions · Descriptions

Lay out field names and values in responsive columns.

## Usage

```tsx
import { ThemeProvider, Descriptions } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Descriptions
        items={[
          { label: 'Region', value: 'North' },
          { label: 'Items', value: 24 },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly DescriptionItem[]` | Yes | — | Pairs each field label with its displayed value. |
| `columns` | `number` | No | `2` | Maximum entries per row. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface DescriptionItem {
  label: ReactNode
  value: ReactNode
  id?: string
}
```

## Notes

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
