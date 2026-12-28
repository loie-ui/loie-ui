# PromptList · Suggested prompts

Render shortcuts for frequent questions. onSelect receives the selected ID.

## Usage

```tsx
import { ThemeProvider, PromptList } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <PromptList
        items={[
          { id: 'pack', title: 'What should I pack?' },
          { id: 'train', title: 'Find a train' },
        ]}
        onSelect={(id) => console.log(id)}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly ChoiceItem[]` | Yes | — | Suggested prompts. Selecting a prompt reports its ID. |
| `onSelect` | `((id: string) => void)` | No | — | Receives the chosen item ID. |
| `label` | `string` | No | — | Identifies the control or the data it presents. |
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

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
