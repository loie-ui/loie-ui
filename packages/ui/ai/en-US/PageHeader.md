# PageHeader · Page header

Use breadcrumbs to show the current page and connect onBack to your router. Choose a heading level for nested pages.

## Usage

```tsx
import { ThemeProvider, PageHeader, CopyButton } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <PageHeader
        title="Field notes"
        level={2}
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Field notes' }]}
        description="Shared with your team"
        actions={<CopyButton text="Field notes">Copy title</CopyButton>}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `React.ReactNode` | Yes | — | Heading displayed for this section. |
| `breadcrumbs` | `readonly { label: string; href?: string; onClick?: () => void; }[]` | No | — | Path from parent pages to the current page, listed last. |
| `description` | `React.ReactNode` | No | — | Supporting detail for the heading or message. |
| `actions` | `React.ReactNode` | No | — | Controls in the action area. |
| `onBack` | `(() => void)` | No | — | Adds a back button. Handle navigation in this callback. |
| `backLabel` | `string` | No | — | Accessible name for the back button. |
| `level` | `1 \| 2 \| 3` | No | `1` | Heading level, rendered as h1, h2 or h3. |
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

- Keep keyboard focus and the current item visible. Keep option identifiers stable when translating labels.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
