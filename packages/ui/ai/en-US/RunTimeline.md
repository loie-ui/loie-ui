# RunTimeline · Run timeline

Use parallel to label concurrent steps. Show public progress only. Retry failed steps or request cancellation of queued and running steps. The host supplies final statuses.

## Usage

```tsx
import { ThemeProvider, RunTimeline } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <RunTimeline
        items={[
          { id: 'start', title: 'Read itinerary', status: 'success' },
          { id: 'rail', title: 'Look up rail fares', status: 'running', parallel: 'A' },
          {
            id: 'bus',
            title: 'Look up bus fares',
            status: 'error',
            parallel: 'A',
            description: 'Request timed out.',
          },
        ]}
        onRetry={(id) => console.log('Retry', id)}
        onCancel={(id) => console.log('Cancel', id)}
      />
    </ThemeProvider>
  )
}
```

## Props

The table includes custom props and common native attributes. See the bundled declarations for the full type.

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly RunStep[]` | Yes | — | Run steps and statuses. Target retries and cancellations by step ID. |
| `onRetry` | `((id: string) => Operation)` | No | — | Retries the requested step by ID in the host. |
| `onCancel` | `((id: string) => Operation)` | No | — | Aborts the requested step by ID in the host. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |
| `aria-label` | `string` | No | — | Accessible name describing the control when no visible label is available. |

### Related types

These declarations describe data shapes. Check the exported flag in manifest.json before importing a type.

```ts
interface RunStep {
  id: string
  title: string
  status: RunStatus
  description?: ReactNode
  /** Steps with the same nonempty label belong to one parallel group. */
  parallel?: string
}

type RunStatus = 'pending' | 'running' | 'success' | 'error' | 'cancelled'

type Operation = void | Promise<void>
```

## Notes

- The component handles presentation and interaction. Implement retrieval, model calls, access control and persistence in the application.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
