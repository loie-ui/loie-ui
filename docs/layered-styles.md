# 用 CSS 层控制覆盖顺序 / CSS cascade layers

已有项目可以继续使用 `style.css`。若业务类要覆盖组件默认样式，在应用的全局 CSS 入口统一换成 `layered.css`。四个包共用 `loie` 层，层序由应用决定。每个包只选一种入口，删掉页面和懒加载路由里重复的普通导入。

Existing projects can keep `style.css`. To let application classes override the defaults, switch the global CSS entry to `layered.css` across all installed UI packages. They share one layer named `loie`. The application chooses its position. Use one entry per package and remove duplicate plain imports, including those in lazy routes.

## 应用入口 / Application stylesheet

先声明层序，再导入组件、主题和需要的扩展。把这个文件作为应用首次载入的样式表。示例使用能解析 npm 包名的 CSS 构建工具。

Make this the first stylesheet in the application. Declare the order before any layer appears, then import React styles, themes, and the extensions you use. This example needs a bundler that resolves npm specifiers in CSS.

```css
@layer reset, loie, app;
@import '@loie-ui/react/layered.css';
@import '@loie-ui/themes/layered.css';

/* 可选 / Optional */
/* @import '@loie-ui/markdown/layered.css'; */
/* @import '@loie-ui/charts/layered.css'; */
/* @import '@loie-ui/wardrobe/layered.css'; */

@layer app {
  .save-action {
    border-radius: 8px;
  }
}
```

```tsx
import { Button } from '@loie-ui/react'
import './app.css'

export function App() {
  return (
    <Button variant="primary" className="save-action">
      Save
    </Button>
  )
}
```

组件和主题都在同一层内，保留先组件、后主题的顺序。若页面固定使用 `tide`，可把上面的主题导入**替换**成下面这一行。需要运行时换装或多个主题时，建议保留完整主题入口。

Within `loie`, load themes after component styles. For a page that only uses `tide`, **replace** the themes import above with this line. Keep the full themes entry for runtime switching or a wardrobe.

```css
@import '@loie-ui/themes/tide.css' layer(loie);
```

## 接入时检查

- **Tailwind**。使用默认分层时，可以在应用最前面写 `@layer theme, base, loie, components, utilities, app;`，接着导入 Tailwind，再按上面的顺序导入 Loie。这样重置样式靠前，工具类靠后。[Tailwind Preflight](https://tailwindcss.com/docs/preflight)
- **全局重置**。同一来源的普通规则中，未分层的规则优先于显式层。把重置规则放进 `reset` 或 `base`，也要检查其他依赖是否再次导入了未分层的组件样式。[CSS 层序](https://www.w3.org/TR/css-cascade-5/#layer-order)
- **内联值和重要声明**。普通业务类不会覆盖同一元素的内联样式。主题色优先通过 `ThemeProvider` 的 `tokens` 设置。两条规则都有 `!important` 时，较早的层优先，避免全局强制覆盖。[层叠顺序](https://www.w3.org/TR/css-cascade-5/#cascade-sort)
- **服务端渲染**。在应用布局处交给构建工具提取 CSS，或让服务端首屏直接链接静态样式。原样部署时每个包要保留各自的 `layered.css`、相邻的 `style.css` 及其相对导入的文件。Node 渲染进程只加载组件。构建工具和浏览器都需要支持 `@import … layer()`，主题细节还依赖 `@scope`。

## Integration checks

- **Tailwind**. With its default layers, start with `@layer theme, base, loie, components, utilities, app;`. Import Tailwind next, then the Loie styles in the order above. This places resets before the kit and utilities after it. [Tailwind Preflight](https://tailwindcss.com/docs/preflight)
- **Global resets**. Normal unlayered author rules take precedence over layered ones. Put resets in `reset` or `base` and check dependencies for additional plain style imports. [Layer order](https://www.w3.org/TR/css-cascade-5/#layer-order)
- **Inline and important declarations**. Normal classes do not override inline values on the same element. Use `ThemeProvider` tokens for palette changes. When both rules use `!important`, the earlier layer wins. [Cascade order](https://www.w3.org/TR/css-cascade-5/#cascade-sort)
- **Server rendering**. Have your framework extract CSS at the layout entry or emit stylesheet links in the initial HTML. For unbundled files, keep each package’s `layered.css` next to its own `style.css` and preserve relative imports. Load components in Node and CSS in the browser. Check support for `@import … layer()` throughout the CSS pipeline and for `@scope` in the browser.
