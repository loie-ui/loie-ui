# @loie-ui/themes

[MIT License](LICENSE) · [许可说明 / Notices](NOTICE.md)

Loie UI 的中性配色与九种插画风格。

A neutral palette and nine illustrated themes for Loie UI. See [NOTICE.md](NOTICE.md) for licensing.

```sh
npm install @loie-ui/themes@1.0.0
```

## 使用方式 / Usage

```ts
import { themes, themeNames, themeLabels } from '@loie-ui/themes'

const ink = themes.amber.dark.text
const options = themeNames.map(name => ({ name, labels: themeLabels[name] }))
```

`themeNames` 包含 `clover`、`lyre`、`amber`、`cloudbell`、`sakura`、`verdant`、`thunder`、`tide`、`glowpost` 和 `neutral`。每套主题提供 `light` 与 `dark` 两组值。配色也可从 `@loie-ui/themes/tokens.json` 读取。

The available themes are `clover`, `lyre`, `amber`, `cloudbell`, `sakura`, `verdant`, `thunder`, `tide`, `glowpost` and `neutral`. Each includes light and dark palettes. Read the same values as JSON from `@loie-ui/themes/tokens.json`.

配合组件库使用时，先加载基础样式，再加载完整主题样式。只需要一种主题时，可将最后一行替换为 `import '@loie-ui/themes/amber.css'` 并指定相应的 ThemeProvider 主题。

When using React components, load base CSS before the theme styles. For a single theme, replace the last import with `import '@loie-ui/themes/amber.css'` and choose the matching theme in ThemeProvider.

```ts
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
```


最外层 ThemeProvider 默认使用 `neutral`，只加载中性外观时可单独导入 `@loie-ui/themes/neutral.css`。要保留原来的四叶绯红，请传 `theme="clover"`。外部角色包需要完整主题样式才能使用所有匹配的装饰。

The root provider defaults to `neutral`. For a neutral-only app import `@loie-ui/themes/neutral.css`. Choose `theme="clover"` to keep the previous default. Use the complete stylesheet to include all matching decorations for imported character packs.
