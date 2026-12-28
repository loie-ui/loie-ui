# RewardTrack · Milestone rewards

Enable claiming at each threshold. For real rewards, validate eligibility on the server and control claimed.

## Usage

```tsx
import { ThemeProvider, RewardTrack } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <RewardTrack
        progress={20}
        items={[
          { id: 'a', title: 'Compass', threshold: 10 },
          { id: 'b', title: 'Lantern', threshold: 30 },
        ]}
      />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `progress` | `number` | Yes | — | Current progress toward the reward milestones. |
| `items` | `readonly RewardItem[]` | Yes | — | Rewards with IDs and progress thresholds. |
| `claimed` | `string[]` | No | Initialized by defaultClaimed | Reward IDs already claimed, controlled by the host. |
| `defaultClaimed` | `string[]` | No | `[]` | Initial claimed IDs when claimed is omitted. |
| `onClaim` | `((id: string) => void)` | No | — | Receives the requested reward ID. Grant and persist rewards in the host. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface RewardItem extends ChoiceItem {
  threshold: number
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
