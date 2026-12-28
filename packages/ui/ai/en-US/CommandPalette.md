# CommandPalette · Command palette

Search labels and keywords. Navigate with the arrows and confirm with Enter. The command arrives in onChange. The button keeps its name, or the one you pass as trigger. Enable the Ctrl or Cmd + K shortcut on one instance per page.

## Usage

```tsx
import { ThemeProvider, CommandPalette } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <CommandPalette
        items={[
          { label: 'New entry', value: 'create', keywords: ['draft'] },
          { label: 'Search archive', value: 'search' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly (Option & { keywords?: string[]; })[]` | Yes | — | Commands with labels and search keywords. Dispatch a chosen command from onChange. |
| `placeholder` | `string` | No | Search commands… | Hint for an empty field. Provide a separate label for the control. |
| `shortcut` | `boolean` | No | `false` | Opt in to a document-level Ctrl/Cmd + K shortcut. Enable it in only one palette. |
| `trigger` | `React.ReactNode` | No | Accessible name or “Command palette” | Button content used to open the panel. |
| `open` | `boolean` | No | Initialized by defaultOpen | Controlled visibility. Handle visibility requests in onOpenChange. |
| `defaultOpen` | `boolean` | No | `false` | Initial visibility when uncontrolled. |
| `onOpenChange` | `((open: boolean) => void)` | No | — | Receives visibility requests. Update open in the parent when controlled. |
| `disabled` | `boolean` | No | No explicit disable | Prevents user interaction. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `value` | `string` | No | Initialized by defaultValue | Controlled command value. The trigger or palette name labels the entry. |
| `defaultValue` | `string` | No | `''` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: string) => void)` | No | — | Receives a command value. The host performs the action. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type Option = { label: string; value: string; disabled?: boolean }
```

## Notes

- Keep keyboard focus and the current item visible. Keep option identifiers stable when translating labels.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
