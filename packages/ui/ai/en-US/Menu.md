# Menu · Navigation menu

Use value for the current page. A value outside the menu marks nothing. Navigate with up and down in vertical menus or left and right in horizontal menus.

## Usage

```tsx
import { ThemeProvider, Menu } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Menu
        items={[
          { value: 'overview', label: 'Overview' },
          { value: 'library', label: 'Library' },
          { value: 'drafts', label: 'Drafts', disabled: true },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly Option[]` | Yes | — | Menu entries with stable values for matching the current page. |
| `orientation` | `"horizontal" \| "vertical"` | No | `'vertical'` | Visual orientation of the navigation items. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `value` | `string` | No | Initialized by defaultValue | Current page value. An unknown value marks no page as current. |
| `defaultValue` | `string` | No | First enabled item | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: string) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type Option = { label: string; value: string; disabled?: boolean }
```

## Notes

- Keep keyboard focus and the current item visible. Keep option identifiers stable when translating labels.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
