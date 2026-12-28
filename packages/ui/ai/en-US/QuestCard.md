# QuestCard · Quest checklist

Check quest steps to advance progress. Seed with done or control the completed IDs via value.

## Usage

```tsx
import { ThemeProvider, QuestCard } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <QuestCard
        title="River survey"
        steps={[
          { id: '1', title: 'Find the bridge', done: true },
          { id: '2', title: 'Record the tide' },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | Yes | — | Heading displayed for this section. |
| `steps` | `readonly QuestStep[]` | Yes | — | Quest steps. Each done flag seeds the initial selection when value is omitted. |
| `value` | `string[]` | No | Initial done flags in steps | Controlled array of selected IDs. |
| `onChange` | `((ids: string[]) => void)` | No | — | Receives the next set of selected IDs. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface QuestStep extends ChoiceItem {
  done?: boolean
}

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
