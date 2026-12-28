# SkillTree · Skill tree

List prerequisite IDs in requires. Remove dependent skills before removing a prerequisite.

## Usage

```tsx
import { ThemeProvider, SkillTree } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <SkillTree
        items={[
          { id: 'read', title: 'Read maps' },
          { id: 'chart', title: 'Chart routes', requires: ['read'] },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly SkillItem[]` | Yes | — | Skill nodes and prerequisites. Give each node a distinct, stable ID. |
| `value` | `string[]` | No | Initialized by defaultValue | Controlled array of selected IDs. |
| `defaultValue` | `string[]` | No | `[]` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((ids: string[]) => void)` | No | — | Receives the next set of selected IDs. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface SkillItem extends ChoiceItem {
  /** IDs of prerequisites. Omitted prerequisites make this a root skill. */
  requires?: readonly string[]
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
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
