# Popover · Popover

Display additional context next to a trigger.

## Usage

```tsx
import { ThemeProvider, Popover } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Popover title="North camp" content="Open from May to October.">
        Camp hours
      </Popover>
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `content` | `React.ReactNode` | Yes | — | Content shown inside the popover. |
| `children` | `string \| React.ReactElement<AnchorProps, string \| React.JSXElementConstructor<any>>` | Yes | — | Trigger text or one focusable React element that accepts interaction events. |
| `title` | `React.ReactNode` | No | Details | Heading displayed for this section. |
| `open` | `boolean` | No | Initialized by defaultOpen | Controlled visibility. Handle visibility requests in onOpenChange. |
| `defaultOpen` | `boolean` | No | `false` | Initial visibility when uncontrolled. |
| `onOpenChange` | `((open: boolean) => void)` | No | — | Receives visibility requests. Update open in the parent when controlled. |
| `placement` | `"left" \| "right" \| "top" \| "bottom"` | No | `'top'` | Preferred position relative to the trigger. |

## Notes

- Provide a text alternative to visual feedback. Check keyboard focus and dismissal behavior.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
