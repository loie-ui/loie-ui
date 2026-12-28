# TableToolbar · Table toolbar

Supply all selected keys across pages. Use the removed key and page 1 from one callback to refresh once. Arrow keys move between actions.

## Usage

```tsx
import { ThemeProvider, TableToolbar, CopyButton } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <TableToolbar
        filters={[{ key: 'team', label: 'Design' }]}
        selectedKeys={['A15', 'B02']}
        actions={(keys) => <CopyButton text={keys.join(', ')}>Copy IDs</CopyButton>}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `filters` | `readonly { key: string; label: string; }[]` | No | `[]` | Keys and labels of applied filters. Store query state in the host. |
| `onRemoveFilter` | `((key: string, page: 1) => void)` | No | — | Issue a single refresh for page 1 with this filter removed. |
| `onClearFilters` | `((page: 1) => void)` | No | — | Receives page 1 on clearing filters. Update filters and data in the host. |
| `selectedKeys` | `readonly K[]` | No | `[]` | Supply the full cross-page selection, including keys outside the visible page. |
| `onClearSelection` | `(() => void)` | No | — | Requests clearing the selection across all pages. |
| `actions` | `React.ReactNode \| ((keys: readonly K[]) => React.ReactNode)` | No | — | Controls or a renderer receiving all selected keys. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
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

- Check empty data, long copy and localized number formats.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
