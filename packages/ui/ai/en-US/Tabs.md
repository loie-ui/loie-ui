# Tabs · Tabs

Use arrow keys, Home and End. With no initial value, the first enabled tab opens. An unknown controlled value shows “No matching content” with no tab selected. Set loading to show progress while waiting for a match. If value names a disabled tab its panel stays visible and keyboard navigation skips it. Hidden panels retain drafts unless destroyInactive is enabled.

## Usage

```tsx
import { ThemeProvider, Tabs } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Tabs
        items={[
          { label: 'Map', value: 'map', children: 'Northern shore' },
          { label: 'Notes', value: 'notes', children: 'Meet at sunrise.' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly (Option & { children?: React.ReactNode; })[]` | Yes | — | Pairs each tab and panel by value. Its children hold the panel content. |
| `variant` | `"line" \| "card" \| "pill"` | No | `'line'` | Visual style of the tab list, such as line, card or pill. |
| `position` | `"left" \| "top"` | No | `'top'` | Position of the tab list relative to the panels. |
| `loading` | `boolean` | No | `false` | Shows a loading hint when no tab matches yet. A matching panel stays available. |
| `destroyInactive` | `boolean` | No | `false` | By default inactive panels stay mounted to preserve form input. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `value` | `string` | No | Initialized by defaultValue | Controlled tab value. A missing match shows the empty state. A matching disabled tab keeps its panel. |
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
