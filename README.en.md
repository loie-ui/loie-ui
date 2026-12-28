# Loie UI

**Skip the default. Build a UI you love.**

[Live site](https://loie-ui.github.io/loie-ui/) · [Watch a pack switch](https://loie-ui.github.io/loie-ui/#/welcome/switch) · [Components](https://loie-ui.github.io/loie-ui/#/components) · [Templates](https://loie-ui.github.io/loie-ui/#/templates) · [Character packs](https://github.com/loie-ui/loie-ui-packs) · [Companion reel](https://loie-ui.github.io/loie-ui/#/welcome/companions) · [中文](README.md)

Loie UI gives developers and coding assistants a shared set of React components for forms, tables and chat. A character pack changes the palette and companion while keeping your draft and selections in place.

<a href="https://loie-ui.github.io/loie-ui/"><picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/reactions-en-US.webp">
  <img alt="Xiaobaici covers her eyes on password focus, reacts to an empty form, celebrates a new task and changes to Classic." src="docs/previews/reactions-en-US.gif" width="100%">
</picture></a>

Choose **Try reactions** on the [live site](https://loie-ui.github.io/loie-ui/). Focus the read-only password field, submit an empty idea, then add a plan. Xiaobaici reacts to each step.

## Quick install

In a React 18.2 or 19 project, install the components and themes together.

```sh
npm install @loie-ui/react@1.0.0 @loie-ui/themes@1.0.0
```

```tsx
import { Button, ThemeProvider } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function App() {
  return (
    <ThemeProvider theme="neutral" locale="en-US">
      <Button variant="primary">Get started</Button>
    </ThemeProvider>
  )
}
```

The two core packages provide 124 components. Add charts, streaming Markdown or character packs as needed. Companion artwork and motion sheets are separate downloads.

## Inside the ticket copilot

Try the [ticket copilot](https://loie-ui.github.io/loie-ui/#/templates/copilot). Start a draft and choose **Suggest next steps**. The reply streams in with a citation and two choices. Select **Prepare a response** and your draft stays in the composer. The demo uses local data and needs no API key.

<a href="https://loie-ui.github.io/loie-ui/#/templates/copilot"><picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/previews/copilot-en-US.webp">
  <img alt="A streaming response with a citation and choices, followed by a proposed reply. The draft stays in the composer." src="docs/previews/copilot-en-US.gif" width="100%">
</picture></a>

## Start from a working page

Open a screenshot to try the template. Each of the [12 application templates](https://loie-ui.github.io/loie-ui/#/templates) includes its source files, styles and instructions for a coding assistant.

| <a href="https://loie-ui.github.io/loie-ui/#/templates/kanban"><picture><source media="(prefers-color-scheme: dark)" srcset="site/public/template-previews/kanban-en-US-dark.webp"><img alt="Project board" src="site/public/template-previews/kanban-en-US-light.webp" width="460"></picture></a><br>[Project board](https://loie-ui.github.io/loie-ui/#/templates/kanban) | <a href="https://loie-ui.github.io/loie-ui/#/templates/analytics"><picture><source media="(prefers-color-scheme: dark)" srcset="site/public/template-previews/analytics-en-US-dark.webp"><img alt="Model usage" src="site/public/template-previews/analytics-en-US-light.webp" width="460"></picture></a><br>[Model usage](https://loie-ui.github.io/loie-ui/#/templates/analytics) |
| :---: | :---: |
| <a href="https://loie-ui.github.io/loie-ui/#/templates/playground"><picture><source media="(prefers-color-scheme: dark)" srcset="site/public/template-previews/playground-en-US-dark.webp"><img alt="Prompt lab" src="site/public/template-previews/playground-en-US-light.webp" width="460"></picture></a><br>[Prompt lab](https://loie-ui.github.io/loie-ui/#/templates/playground) | <a href="https://loie-ui.github.io/loie-ui/#/templates/inventory"><picture><source media="(prefers-color-scheme: dark)" srcset="site/public/template-previews/inventory-en-US-dark.webp"><img alt="Inventory" src="site/public/template-previews/inventory-en-US-light.webp" width="460"></picture></a><br>[Inventory](https://loie-ui.github.io/loie-ui/#/templates/inventory) |

[Template index](site/template-index.ts) · [Explore 8 ECharts components](https://loie-ui.github.io/loie-ui/#/charts) · [Chart docs](packages/charts/README.md)

## Build with a coding assistant

Use the [Loie UI skill](skills/loie-ui/SKILL.md) or pick a task in the offline AI guide. A useful first prompt is “Add a Loie UI character picker to my existing page. Let me preview, apply and reset a look. Preserve my draft and test that the companion leaves the mobile controls clickable.”

The installed `@loie-ui/react/ai` directory includes a [pack switcher](packages/ui/ai/examples/pack-switcher.tsx) and a [streaming reply with choices](packages/ui/ai/examples/stream-and-choose.tsx). For other tasks start with `context.json` and the relevant English guide. The library keeps services and permissions in the application.

## Packages and development resources

- [React components](packages/ui/README.md) and [theme tokens](packages/themes/README.md)
- [Streaming Markdown](packages/markdown/README.md) and [optional charts](packages/charts/README.md)
- [Character pack reader](packages/characters/README.md), [wardrobe](packages/wardrobe/README.md) and [data repository interface](docs/character-pick.md)

[API index](packages/ui/ai/llms.txt) · [AI guide](https://loie-ui.github.io/loie-ui/#/ai) · [Release notes](CHANGELOG.md) · [GitHub Pages](docs/github-pages.md)

## Try the source

Use Node.js 22.12 or a compatible newer version. Build the components and the documentation from the repository root.

```sh
npm ci
npm run build
npm run preview:offline
npm run pack:local
```

Open `artifacts/preview/index.html` or run `npm run dev`. Click the half-body companion at the lower right to wave, drag to reposition or minimize and restore with the bow. It gives way to the inline demo. Open a template for its TSX, CSS and a task-specific prompt. All AI responses and analytics records are local examples.

For an offline install or a local build check, copy both archives from `artifacts/` to the target project and run this command instead. Skip this step if you installed from npm.

```sh
npm install ./loie-ui-themes-1.0.0.tgz ./loie-ui-react-1.0.0.tgz
```

## Preview your own pack

After building locally, use a file you have permission to use.

```sh
npm run preview:personal -- "/path/to/companion.aur"
```

Open `artifacts/personal-previews/personal/index.html` and choose **Packs**. The file is embedded in the page. Installation still requires a confirmation. Add `--name another-look` to create a second preview. Keep this private folder out of deployments. The public offline preview and `dist` stay separate.

## Artwork and license

Pick a portrait on the [home page](https://loie-ui.github.io/loie-ui/) to switch the palette, illustration and corner companion. Open **All 24** to browse 25 looks. Eleven have motion, and fourteen are still portraits. A pinned or disabled companion keeps that preference.

Open **Packs → Catalog** to preview and install half or full portraits. For an offline project, download a .aur from the [collection](https://github.com/loie-ui/loie-ui-packs) and open **Local**. Trying a site character never installs it or grants motion permission to imported files. The [two optional HD kits](https://github.com/loie-ui/loie-ui-packs/releases/tag/v1.1.0) include full sets of 60 actions and a React integration example.

Watch the [real switch](https://loie-ui.github.io/loie-ui/#/welcome/switch) and [11-character reel](https://loie-ui.github.io/loie-ui/#/welcome/companions). Fan art is for noncommercial use only. Check [source credits and terms](NOTICE.md#companions) before deploying your own site.

The website has its own Xiaobaici animation sheets. Her two [downloadable character packs](https://github.com/loie-ui/loie-ui-packs) are available separately. The [artwork license](XIAOBAICI-LICENSE.md) permits integration in paid products and free sharing of credited adaptations. Separate sales require permission. The UI package ships a CSS companion and supports your own authorized artwork. See [credits, terms and removal requests](https://github.com/loie-ui/loie-ui-packs#licenses) for artwork. [MIT](LICENSE) covers the original software and documentation. See [notices](NOTICE.md), [contributing](CONTRIBUTING.md) and [security reports via public Issues](SECURITY.md).
