# DialogueBox · Dialogue

Render a speaker, dialogue and branching options. Use onSelect to advance the scene.

## Usage

```tsx
import { ThemeProvider, DialogueBox } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <DialogueBox
        speaker="Guide"
        options={[
          { id: 'walk', title: 'Take the trail' },
          { id: 'wait', title: 'Wait until dawn' },
        ]}
        onSelect={(id) => console.log(id)}
      >
        Shall we go?
      </DialogueBox>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `speaker` | `string` | Yes | — | Name of the speaker. |
| `children` | `React.ReactNode` | Yes | — | Content rendered inside the component. |
| `options` | `readonly ChoiceItem[]` | No | `[]` | Available replies. Choosing one reports its ID. |
| `onSelect` | `((id: string) => void)` | No | — | Receives the chosen item ID. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface ChoiceItem {
  id: string
  title: string
  description?: ReactNode
  icon?: ReactNode
  disabled?: boolean
}
```

## Notes

- Keep business state in your app. Use artwork that you may redistribute.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
