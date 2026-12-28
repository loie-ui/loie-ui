# Anchor · On-page links

Provide element IDs without hash marks. Use offset to account for a sticky header.

## Usage

```tsx
import { ThemeProvider, Anchor } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <div>
        <Anchor
          items={[
            { id: 'trail-start', label: 'Start' },
            { id: 'trail-end', label: 'Finish' },
          ]}
        />
        <p id="trail-start">Forest gate</p>
        <p id="trail-end">Lake</p>
      </div>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly { label: string; id: string; }[]` | Yes | — | Section IDs without the leading hash and their navigation labels. |
| `offset` | `number` | No | `12` | Top offset in pixels for detecting the current section. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `value` | `string` | No | Initialized by defaultValue | Current section ID. Omit to track the scroll position. |
| `defaultValue` | `string` | No | First item ID | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((value: string) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |

## Notes

- Keep keyboard focus and the current item visible. Keep option identifiers stable when translating labels.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
