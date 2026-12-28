# InventoryGrid · Inventory

Show inventory quantities and rarity. Select a slot to read its description.

## Usage

```tsx
import { ThemeProvider, InventoryGrid } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <InventoryGrid
        defaultValue="a"
        items={[
          { id: 'a', name: 'Sunstone', count: 3, rarity: 4, description: 'A warm glow.' },
          { id: 'b', name: 'Flint', count: 8, rarity: 2 },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly InventoryItem[]` | Yes | — | Items identified by ID with names, quantities and preview details. |
| `value` | `string` | No | Initialized by defaultValue | Controlled ID of the selected item. |
| `defaultValue` | `string` | No | `''` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((id: string) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |
| `label` | `string` | No | — | Identifies the control or the data it presents. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface InventoryItem {
  id: string
  name: string
  count?: number
  icon?: ReactNode
  rarity?: Rarity
  disabled?: boolean
  description?: ReactNode
}

type Rarity = 1 | 2 | 3 | 4 | 5
```

## Notes

- Keep business state in your app. Use artwork that you may redistribute.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
