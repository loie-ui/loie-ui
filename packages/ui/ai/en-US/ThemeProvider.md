# ThemeProvider

Wrap an application or a subtree. Each provider renders a div and shares configuration via React context and CSS variables. Defaults below apply to the root. Nested providers inherit unspecified options.

```tsx
import { ThemeProvider, Button } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Preferences() {
  return (
    <ThemeProvider theme="lyre" mode="system" locale="en-US">
      <Button variant="primary">Save</Button>
      <ThemeProvider theme="amber" tokens={{ radius: '8px' }}>
        <Button>Preview</Button>
      </ThemeProvider>
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `size` | `ComponentSize` | No | Root 'medium', inherited when nested | Control size for this subtree. Individual components can override it. |
| `theme` | `"clover" \| "lyre" \| "amber" \| "cloudbell" \| "sakura" \| "verdant" \| "thunder" \| "tide" \| "glowpost" \| "neutral"` | No | Root 'neutral', inherited when nested | Registered theme ID for this scope. Keep the app key stable while switching appearance. |
| `pack` | `ThemePack` | No | Inherit the parent pack when theme is omitted | Validated ThemePack overriding theme. Decode and adapt external .aur files before passing them here. |
| `mode` | `Mode` | No | Root 'light', inherited when nested | Light, dark or system preference. System mode starts light on the server. |
| `locale` | `LocaleCode` | No | Root 'zh-CN', inherited when nested | BCP 47 locale. Chinese locales use Chinese copy. Other locales fall back to English. |
| `tokens` | `Partial<Palette>` | No | Theme with inherited overrides | Overrides visual tokens in this scope. Check on-primary contrast after changing primary. |
| `messages` | `Readonly<Record<string, string>>` | No | Inherit translations for the same locale | Translations keyed by built-in English copy. Changing locale starts a separate dictionary. |
| `className` | `string` | No | `''` | Adds CSS classes alongside the built-in classes. |
| `dir` | `string` | No | Root 'ltr', inherited when nested | Text direction. rtl also affects supported layout and arrow-key navigation. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `tabIndex` | `number` | No | — | Controls tab order. Use -1 for programmatic focus outside the tab sequence. |
| `title` | `string` | No | — | Native title hint. Also provide a visible label where needed. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |
| `children` | `React.ReactNode` | No | — | Subtree sharing the theme, control size, locale and direction. |
| `onFocus` | `React.FocusEventHandler<HTMLDivElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<HTMLDivElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLDivElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLDivElement>` | No | — | Receives the React click event. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type ComponentSize = 'small' | 'medium' | 'large'

interface ThemePack {
  id: string
  /** Predefined shape from a validated character manifest. No CSS or drawing instructions. */
  motif?: 'wave' | 'wing' | 'spark' | 'leaf'
  labels: readonly [string, string]
  light: Palette
  dark: Palette
  gem: readonly [string, string, string]
  frame: string
  glyph: string
  nib: string
  charm: string
  trail: readonly [number, number, number]
  effect: 'leaf' | 'feather' | 'ginkgo' | 'crystal' | 'petal' | 'bubble' | 'firefly'
  art?: 'svg' | 'png'
}

type Palette = {
  primary: string
  text: string
  muted: string
  bg: string
  surface: string
  line: string
  soft: string
  gold: string
  radius: string
  'on-primary': string
  success: string
  danger: string
  focus: string
  accent: string
}

type Mode = 'light' | 'dark' | 'system'

type LocaleCode = 'zh-CN' | 'en-US' | (string & {})
```

Set mode to light, dark or system. System mode starts light on the server and listens for client preference changes. Preserve the tree when switching themes. Using the active theme as the root key resets local state.

Override colors and radii with tokens. Add translations with messages. If a custom portal renders outside the provider, carry theme styles to its container.

[i18n](./i18n.md) · [Themes](./themes.md) · [Import character packs](./characters.md)
