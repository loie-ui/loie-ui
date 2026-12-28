# Calendar · Calendar

Select a YYYY-MM-DD date. Navigate with arrows or change months with Page Up and Page Down.

## Usage

```tsx
import { ThemeProvider, Calendar } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function Example() {
  return (
    <ThemeProvider theme="clover" mode="light" locale="en-US">
      <Calendar defaultValue="2026-06-18" />
    </ThemeProvider>
  )
}
```

## Props

| Name | Type | Required | Default or omission | Description |
| --- | --- | --- | --- | --- |
| `value` | `string` | No | Initialized by defaultValue | Controlled calendar day in YYYY-MM-DD form, independent of time zones. |
| `defaultValue` | `string` | No | `''` | Initial uncontrolled value. Use either defaultValue or value. |
| `onChange` | `((day: string) => void)` | No | — | Receives the new value after user input. Update value in controlled mode. |
| `firstDayOfWeek` | `0 \| 1` | No | Sunday for en-US, Monday otherwise | Start of the week. Use 0 for Sunday or 1 for Monday. |
| `disabledDate` | `((day: string) => boolean)` | No | — | Return true to disable the given YYYY-MM-DD date. |
| `label` | `string` | No | — | Identifies the control or the data it presents. |
| `id` | `string` | No | — | Element ID for labels and descriptions. Keep it unique in the document. |
| `className` | `string` | No | — | Adds CSS classes alongside the built-in classes. |
| `style` | `React.CSSProperties` | No | — | Local React styles. Width and positioning overrides can change layout. |

## Notes

- Check empty data, long copy and localized number formats.
- For controlled usage update the value in onChange. Use defaultValue to set only an initial value.

[ThemeProvider](./ThemeProvider.md) · [i18n](./i18n.md) · [Themes](./themes.md)
