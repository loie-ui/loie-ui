# Tree · Tree

Use arrows to navigate and expand. Select with Space or Enter. Supply unique IDs.

## Usage

```tsx
import { ThemeProvider, Tree } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Tree
        defaultExpanded={['a']}
        items={[
          {
            id: 'a',
            label: 'Travel notes',
            children: [
              { id: 'b', label: 'North ridge' },
              { id: 'c', label: 'East gate' },
            ],
          },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly TreeNode[]` | Yes | — | Tree nodes. Use unique IDs to disambiguate labels across levels. |
| `value` | `string` | No | Initialized by defaultValue | Selected node ID. Expansion is controlled separately by expanded. |
| `defaultValue` | `string` | No | `''` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((id: string) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |
| `expanded` | `string[]` | No | Initialized by defaultExpanded | Controlled list of expanded node IDs. |
| `defaultExpanded` | `string[]` | No | `[]` | Initially expanded node IDs when uncontrolled. |
| `onExpand` | `((ids: string[]) => void)` | No | — | Receives the list of expanded IDs after toggling a node. |
| `label` | `string` | No | Directory | Identifies the control or the data it presents. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface TreeNode {
  id: string
  label: string
  icon?: ReactNode
  children?: readonly TreeNode[]
  disabled?: boolean
}
```

## Notes

- Check empty data, long copy and localized number formats.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
