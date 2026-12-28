# Themes and design tokens

The root ThemeProvider defaults to neutral. Nested providers inherit their parent. Use theme for a registered appearance or pack for a validated character theme. useTheme() exposes the effective themeId, mode, resolvedMode, locale, dir, tokens and localization helpers. [Import and error recovery](./characters.md)

```tsx
import { ThemeProvider, useTheme, ElementSeal, themeNames } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

function Sample() {
  const { theme, resolvedMode, tokens } = useTheme()
  return (
    <div style={{ background: tokens.surface, color: tokens.text }}>
      <ElementSeal /> {theme} · {resolvedMode}
    </div>
  )
}

export function Preview() {
  return themeNames.map((theme) => (
    <ThemeProvider key={theme} theme={theme} mode="system">
      <Sample />
    </ThemeProvider>
  ))
}
```

| Theme | Label | Light primary | Dark primary |
| --- | --- | --- | --- |
| `clover` | Clover | `#b52b22` | `#b82a22` |
| `lyre` | Lyre | `#006b59` | `#006d58` |
| `amber` | Amber | `#78380e` | `#f7bc51` |
| `cloudbell` | Cloudbell | `#394b9e` | `#4355bc` |
| `sakura` | Sakura | `#224996` | `#2155bb` |
| `verdant` | Verdant | `#32651f` | `#a8d961` |
| `thunder` | Thunder | `#5a3499` | `#c4a3ff` |
| `tide` | Tide | `#10518d` | `#69cef5` |
| `glowpost` | Glowpost | `#0a5665` | `#8cf1cd` |
| `neutral` | Neutral | `#2754aa` | `#9ebfff` |

## CSS

Use the variables below for theme-aware styling. When overriding primary, verify on-primary text contrast and visible focus outlines.

`--au-primary`, `--au-text`, `--au-muted`, `--au-bg`, `--au-surface`, `--au-line`, `--au-soft`, `--au-gold`, `--au-radius`, `--au-accent`, `--au-on-primary`, `--au-success`, `--au-danger`, `--au-focus`

Import themeNames, themeLabels or themes from @loie-ui/themes to use palette data independently.

[ThemeProvider](./ThemeProvider.md)
