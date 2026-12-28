# Icon · Icon

Line icons inherit text color. Give icon actions a button label.

## Usage

```tsx
import { ThemeProvider, Space, Icon } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Space>
        <Icon name="book" />
        <Icon name="star" />
        <Icon name="spark" />
      </Space>
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `name` | `IconName` | Yes | — | Icon identifier from the installed iconNames list. |
| `size` | `number` | No | `18` | Display size in CSS pixels. |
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

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
type IconName = "plus" | "minus" | "close" | "check" | "search" | "left" | "right" | "down" | "up" | "menu" | "grid" | "list" | "globe" | "moon" | "sun" | "system" | "copy" | "edit" | "trash" | "star" | "send" | "stop" | "eye" | "book" | "heart" | "download" | "upload" | "spark" | "info" | "calendar" | "folder" | "code" | "filter" | "more" | "arrow" | "link" | "robot" | "agent" | "agents" | "model" | "brain" | "reasoning" | "training" | "inference" | "token" | "context" | "prompt" | "assistant" | "wand" | "chip" | "neural" | "rag" | "vector" | "embedding" | "memory" | "knowledge" | "plugin" | "mcp" | "tools" | "workflow" | "pipeline" | "web-search" | "function-call" | "fine-tune" | "temperature" | "streaming" | "stop-generation" | "regenerate" | "thinking" | "chat" | "new-chat" | "conversations" | "quote" | "citation" | "thumb-up" | "thumb-down" | "cost" | "safety" | "code-block" | "translate" | "image-generation" | "speech-to-text" | "text-to-speech" | "multi-modal" | "image" | "camera" | "video" | "microphone" | "mic-off" | "waveform" | "speaker" | "mute" | "play" | "pause" | "record" | "scan" | "crop" | "palette" | "database" | "server" | "cloud" | "table" | "dashboard" | "chart-bar" | "chart-line" | "chart-pie" | "network" | "layers" | "terminal" | "api" | "branch" | "key" | "monitor" | "wallet" | "attachment" | "share" | "save" | "undo" | "redo" | "pin" | "refresh" | "settings" | "lock" | "unlock" | "eye-off" | "sort" | "expand" | "shrink" | "zoom-in" | "zoom-out" | "home" | "back" | "external-link" | "history" | "sidebar" | "compass" | "map" | "location" | "bookmark" | "user" | "users" | "bell" | "clock" | "mail" | "alert" | "help" | "leaf" | "lightning" | "trophy" | "flag" | "gift" | "tag" | "file"
```

## Notes

- Label actions in words. Use icons and color as additional cues.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
