# ElementSeal · Element seal

Use the active theme or choose a motif. Add label for meaningful images.

## Usage

```tsx
import { ThemeProvider, Space, ElementSeal } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Space>
        <ElementSeal theme="clover" />
        <ElementSeal theme="lyre" />
        <ElementSeal theme="amber" />
        <ElementSeal theme="cloudbell" />
        <ElementSeal theme="sakura" />
        <ElementSeal theme="verdant" />
        <ElementSeal theme="thunder" />
        <ElementSeal theme="tide" />
        <ElementSeal theme="glowpost" />
        <ElementSeal theme="neutral" />
      </Space>
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `theme` | `"clover" \| "lyre" \| "amber" \| "cloudbell" \| "sakura" \| "verdant" \| "thunder" \| "tide" \| "glowpost" \| "neutral"` | No | Inherited from the current provider | Selects a registered theme ID. |
| `size` | `number` | No | `40` | Display size in CSS pixels. |
| `label` | `string` | No | — | Accessible name for a meaningful seal. Omit for a decorative seal. |
| `ref` | `React.Ref<SVGSVGElement>` | No | — | Access the underlying element to focus, measure or manage the form field. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `tabIndex` | `number` | No | — | Controls tab order. Use -1 for programmatic focus outside the tab sequence. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |
| `children` | `React.ReactNode` | No | — | Content rendered inside the component. |
| `onFocus` | `React.FocusEventHandler<SVGSVGElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<SVGSVGElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onKeyDown` | `React.KeyboardEventHandler<SVGSVGElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<SVGSVGElement>` | No | — | Receives the React click event. |

## Notes

- Label actions in words. Use icons and color as additional cues.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
