# Cascader · Cascader

Choose successive levels and receive the path as a string array. Siblings need unique values. Enable changeOnSelect to select a branch.

## Usage

```tsx
import { ThemeProvider, Cascader } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Cascader
        showSearch
        allowClear
        placeholder="Region / Cluster / Service"
        aria-label="Service path"
        options={[
          {
            label: 'East',
            value: 'east',
            children: [
              {
                label: 'Cluster A',
                value: 'a',
                children: [
                  { label: 'Search', value: 'search' },
                  { label: 'Chat', value: 'chat' },
                ],
              },
              {
                label: 'Cluster B',
                value: 'b',
                children: [{ label: 'Images', value: 'image' }],
              },
            ],
          },
          {
            label: 'West',
            value: 'west',
            children: [
              {
                label: 'Cluster C',
                value: 'c',
                children: [{ label: 'Vision', value: 'vision' }],
              },
            ],
          },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `options` | `readonly TreeOption[]` | Yes | — | Nested branches. A full path identifies a choice. |
| `placeholder` | `string` | No | Select an option | Hint for an empty field. Provide a separate label for the control. |
| `virtual` | `boolean` | No | No windowing for cascades | Windowing only applies to flat lists. This control keeps its hierarchical layout. |
| `showSearch` | `boolean` | No | `false` | Adds a search field to filter the open list. |
| `allowClear` | `boolean` | No | `false` | Offers a clear button and reports an empty selection. |
| `open` | `boolean` | No | Initialized by defaultOpen | Controlled visibility. Handle visibility requests in onOpenChange. |
| `defaultOpen` | `boolean` | No | `false` | Initial visibility when uncontrolled. |
| `onOpenChange` | `((open: boolean) => void)` | No | — | Receives visibility requests. Update open in the parent when controlled. |
| `onSearch` | `((value: string) => void)` | No | — | Receives the search text. Fetch and cancel remote results in the host. |
| `loading` | `boolean` | No | Not loading | Shows that choices are loading. The host fetches data and discards late responses. |
| `size` | `ComponentSize` | No | Inherited from the current provider | Overrides the control size inherited from ThemeProvider. |
| `emptyText` | `React.ReactNode` | No | No matches | Content displayed when there are no matching records. |
| `optionRender` | `((item: TreeOption) => React.ReactNode)` | No | — | Customizes the visible option content without changing its value. |
| `value` | `string[]` | No | Initialized by defaultValue | Controlled path of values from the root to the selected node. |
| `defaultValue` | `string[]` | No | No path | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: string[]) => void)` | No | — | Receives the full path from the root, or an empty array when cleared. |
| `changeOnSelect` | `boolean` | No | `false` | Allows a partial path to be committed at an intermediate level. Otherwise only leaves commit. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `tabIndex` | `number` | No | — | Controls tab order. Use -1 for programmatic focus outside the tab sequence. |
| `title` | `string` | No | — | Native title hint. Also provide a visible label where needed. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |
| `onFocus` | `React.FocusEventHandler<HTMLSelectElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<HTMLSelectElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLSelectElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLSelectElement>` | No | — | Receives the React click event. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface TreeOption extends Option {
  children?: readonly TreeOption[]
  group?: string
  keywords?: string[]
  description?: string
}

type Option = { label: string; value: string; disabled?: boolean }

type ComponentSize = 'small' | 'medium' | 'large'
```

## Notes

- Associate controls with visible labels. Set name on native fields submitted with a form.
- Select and TreeSelect support mode="multiple" with string arrays and require unique values. Cascader requires unique sibling values. Plain flat lists over 200 entries use fixed-height virtualization unless virtual is false. Rich and grouped options retain full rendering.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
