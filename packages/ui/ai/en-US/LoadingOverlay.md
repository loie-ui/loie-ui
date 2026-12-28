# LoadingOverlay · Loading overlay

Disable covered controls while waiting for data.

## Usage

```tsx
import { ThemeProvider, LoadingOverlay } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <LoadingOverlay label="Syncing…">
        <div style={{ width: 240, padding: 24 }}>Journal entries</div>
      </LoadingOverlay>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `loading` | `boolean` | No | `true` | Shows the loading layer and makes covered content inert. |
| `label` | `React.ReactNode` | No | — | Identifies the control or the data it presents. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |

## Notes

- Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
