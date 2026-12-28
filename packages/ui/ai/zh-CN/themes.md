# 主题与设计变量

最外层 ThemeProvider 未指定主题时使用 neutral。嵌套时继承上层。使用 theme 显式选择内置外观，使用 pack 应用已验证的角色包。useTheme() 返回实际的 themeId、mode、resolvedMode、locale、dir、tokens 和国际化方法。[导入与错误处理](./characters.md)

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

| 主题 | 名称 | 浅色主色 | 深色主色 |
| --- | --- | --- | --- |
| `clover` | 四叶绯红 | `#b52b22` | `#b82a22` |
| `lyre` | 风吟青羽 | `#006b59` | `#006d58` |
| `amber` | 玄岩琥珀 | `#78380e` | `#f7bc51` |
| `cloudbell` | 云海清铃 | `#394b9e` | `#4355bc` |
| `sakura` | 樱色来信 | `#224996` | `#2155bb` |
| `verdant` | 森境新芽 | `#32651f` | `#a8d961` |
| `thunder` | 霆光紫翎 | `#5a3499` | `#c4a3ff` |
| `tide` | 潮汐剧场 | `#10518d` | `#69cef5` |
| `glowpost` | 萤结春邮 | `#0a5665` | `#8cf1cd` |
| `neutral` | 中性 | `#2754aa` | `#9ebfff` |

## CSS

使用以下变量保持一致的配色。自定义主色时一并核对 on-primary 文本对比度和 focus 焦点边线。

`--au-primary`, `--au-text`, `--au-muted`, `--au-bg`, `--au-surface`, `--au-line`, `--au-soft`, `--au-gold`, `--au-radius`, `--au-accent`, `--au-on-primary`, `--au-success`, `--au-danger`, `--au-focus`

从 @loie-ui/themes 导入 themeNames、themeLabels 或 themes 可单独读取配色数据。

[ThemeProvider](./ThemeProvider.md)
