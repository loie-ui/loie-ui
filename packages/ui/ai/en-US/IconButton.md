# IconButton · Icon button

Supply the accessible name of the action.

## Usage

```tsx
import { ThemeProvider, IconButton } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <IconButton name="edit" label="Edit" />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `name` | `IconName` | Yes | — | Icon to display. |
| `label` | `string` | Yes | — | Accessible action name, for example “Remove attachment”. |
| `variant` | `"danger" \| "primary" \| "outline" \| "ghost" \| "solid" \| "soft" \| "dashed" \| "text" \| "link"` | No | `'ghost'` | Button appearance. Both solid and primary use a filled background. |
| `tone` | `"default" \| "success" \| "warning" \| "danger" \| "info"` | No | danger for variant="danger", otherwise default | Semantic colour for success, warning, danger or information, independent of variant. |
| `size` | `"small" \| "medium" \| "large"` | No | Inherited from the current provider | Overrides the control size inherited from ThemeProvider. |
| `loading` | `boolean` | No | Not loading | Replaces the icon with a spinner and disables clicks while keeping the label. |
| `block` | `boolean` | No | Intrinsic width | Makes the button fill the available width. |
| `disabled` | `boolean` | No | — | Prevents user interaction. |
| `form` | `string` | No | — | ID of the owning form, including for controls rendered outside it. |
| `type` | `"submit" \| "reset" \| "button"` | No | `'button'` | Native button behaviour. Set submit explicitly to submit a form. |
| `value` | `string \| number \| readonly string[]` | No | — | Submit button value, used together with name. |
| `autoFocus` | `boolean` | No | — | Requests focus when the control mounts. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `tabIndex` | `number` | No | — | Controls tab order. Use -1 for programmatic focus outside the tab sequence. |
| `title` | `string` | No | — | Native title hint. Also provide a visible label where needed. |
| `aria-describedby` | `string` | No | — | Space-separated IDs of elements that describe the control. |
| `aria-expanded` | `boolean \| "true" \| "false"` | No | — | Reports whether the associated region is expanded. |
| `aria-invalid` | `boolean \| "true" \| "false" \| "grammar" \| "spelling"` | No | — | Indicates a validation error to assistive technology. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |
| `aria-labelledby` | `string` | No | — | IDs of the elements that label the control. |
| `aria-pressed` | `boolean \| "true" \| "false" \| "mixed"` | No | — | Reports a toggle button state. Use mixed for a partial state. |
| `onFocus` | `React.FocusEventHandler<HTMLButtonElement>` | No | — | Fires when the element or one of its descendants gains focus. |
| `onBlur` | `React.FocusEventHandler<HTMLButtonElement>` | No | — | Fires when the element or one of its descendants loses focus. |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLButtonElement>` | No | — | Handles key presses. Check event.key for the key name. |
| `onClick` | `React.MouseEventHandler<HTMLButtonElement>` | No | — | Receives the React click event. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type IconName = "plus" | "minus" | "close" | "check" | "search" | "left" | "right" | "down" | "up" | "menu" | "grid" | "list" | "globe" | "moon" | "sun" | "system" | "copy" | "edit" | "trash" | "star" | "send" | "stop" | "eye" | "book" | "heart" | "download" | "upload" | "spark" | "info" | "calendar" | "folder" | "code" | "filter" | "more" | "arrow" | "link" | "robot" | "agent" | "agents" | "model" | "brain" | "reasoning" | "training" | "inference" | "token" | "context" | "prompt" | "assistant" | "wand" | "chip" | "neural" | "rag" | "vector" | "embedding" | "memory" | "knowledge" | "plugin" | "mcp" | "tools" | "workflow" | "pipeline" | "web-search" | "function-call" | "fine-tune" | "temperature" | "streaming" | "stop-generation" | "regenerate" | "thinking" | "chat" | "new-chat" | "conversations" | "quote" | "citation" | "thumb-up" | "thumb-down" | "cost" | "safety" | "code-block" | "translate" | "image-generation" | "speech-to-text" | "text-to-speech" | "multi-modal" | "image" | "camera" | "video" | "microphone" | "mic-off" | "waveform" | "speaker" | "mute" | "play" | "pause" | "record" | "scan" | "crop" | "palette" | "database" | "server" | "cloud" | "table" | "dashboard" | "chart-bar" | "chart-line" | "chart-pie" | "network" | "layers" | "terminal" | "api" | "branch" | "key" | "monitor" | "wallet" | "attachment" | "share" | "save" | "undo" | "redo" | "pin" | "refresh" | "settings" | "lock" | "unlock" | "eye-off" | "sort" | "expand" | "shrink" | "zoom-in" | "zoom-out" | "home" | "back" | "external-link" | "history" | "sidebar" | "compass" | "map" | "location" | "bookmark" | "user" | "users" | "bell" | "clock" | "mail" | "alert" | "help" | "leaf" | "lightning" | "trophy" | "flag" | "gift" | "tag" | "file"
```

## Notes

- Label actions in words. Use icons and color as additional cues.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
