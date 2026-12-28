# AppShell · App shell

Desktop collapse and mobile drawer state are independent. The workspace keeps drafts across resizes. Lift navigation state to the parent to retain it across breakpoints.

## Usage

```tsx
import { ThemeProvider, AppShell, Link, Input } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <AppShell
        header={<strong>Workspace</strong>}
        nav={<Link href="#/themes">Themes</Link>}
      >
        <Input aria-label="Draft" placeholder="Type a draft, then resize" />
      </AppShell>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `nav` | `React.ReactNode` | Yes | — | Navigation shared by the sidebar and drawer. Lift navigation state into the host across layout changes. |
| `children` | `React.ReactNode` | Yes | — | Content rendered inside the component. |
| `header` | `React.ReactNode` | No | — | Header content next to the navigation button. |
| `aside` | `React.ReactNode` | No | — | Supplementary panel that wraps under the workspace in narrow containers. |
| `collapsed` | `boolean` | No | Initialized by defaultCollapsed | Controls the desktop sidebar independently from the mobile drawer. |
| `defaultCollapsed` | `boolean` | No | `false` | Initial collapsed state when uncontrolled. |
| `onCollapsedChange` | `((collapsed: boolean) => void)` | No | — | Receives the requested desktop sidebar state. |
| `mobileOpen` | `boolean` | No | Initialized by defaultMobileOpen | Controls the navigation drawer on narrow screens. |
| `defaultMobileOpen` | `boolean` | No | `false` | Initial uncontrolled state of the mobile drawer. |
| `onMobileOpenChange` | `((open: boolean) => void)` | No | — | Receives the requested mobile drawer state. |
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

- Check wrapping with long labels and narrow screens. Avoid fixed content heights.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
