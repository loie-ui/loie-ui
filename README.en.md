# Loie UI

[Live docs](https://loie-ui.github.io/loie-ui/) · [Companion reel](https://loie-ui.github.io/loie-ui/#/welcome/companions) · [Character packs](https://github.com/loie-ui/loie-ui-packs) · [中文](README.md) · [API index](packages/ui/ai/llms.txt) · [Templates](site/template-index.ts) · [Agent skill](skills/loie-ui/SKILL.md) · [Release notes](CHANGELOG.md) · [GitHub Pages](docs/github-pages.md)

A bilingual React and TypeScript library with 124 base components, 12 working templates and 8 optional Apache ECharts components. Change the look while preserving drafts, selections and application state.

## Quick install

```sh
npm install @loie-ui/react@1.0.0 @loie-ui/themes@1.0.0
```

See [artwork terms, credits and removal requests](https://github.com/loie-ui/loie-ui-packs#licenses) for separate artwork permissions.

## Try the source

Use Node.js 22.12 or a compatible newer version. Build the components and the documentation from the repository root.

```sh
npm ci
npm run build
npm run preview:offline
npm run pack:local
```

Open `artifacts/preview/index.html` or run `npm run dev`. Click the half-body companion at the lower right to wave, drag to reposition or minimize and restore with the bow. It gives way to the inline demo. Choose “Try reactions” to see Xiaobaici cover her eyes, respond to validation and celebrate a saved note. The password field is read-only. Open a template for its TSX, CSS and a task-specific prompt. All AI responses and analytics records are local examples.

## Use in another React project

Install matching versions in your React 18.2 or 19 application.

```sh
npm install @loie-ui/themes@1.0.0 @loie-ui/react@1.0.0
```

For a local build, use the archives below.

Copy the matching archives from `artifacts/`. Install the two core packages and import their styles once at the application root.

```sh
npm install ./loie-ui-themes-1.0.0.tgz ./loie-ui-react-1.0.0.tgz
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

- [React components](packages/ui/README.md) and [theme tokens](packages/themes/README.md)
- [Streaming Markdown](packages/markdown/README.md) and [optional charts](packages/charts/README.md)
- [Character pack reader](packages/characters/README.md), [wardrobe](packages/wardrobe/README.md) and [data repository interface](docs/character-pick.md)

## Build with a coding assistant

Use the [Loie UI skill](skills/loie-ui/SKILL.md) or pick a task in the offline AI guide. A useful first prompt is “Add a Loie UI character picker to my existing page. Let me preview, apply and reset a look. Preserve my draft and test that the companion leaves the mobile controls clickable.”

The installed `@loie-ui/react/ai` directory includes a [pack switcher](packages/ui/ai/examples/pack-switcher.tsx) and a [streaming reply with choices](packages/ui/ai/examples/stream-and-choose.tsx). For other tasks start with `context.json` and the relevant English guide. The library keeps services and permissions in the application.

## Preview your own pack

After building locally, use a file you have permission to use.

```sh
npm run preview:personal -- "/path/to/companion.aur"
```

Open `artifacts/personal-previews/personal/index.html` and choose **Packs**. The file is embedded in the page. Installation still requires a confirmation. Add `--name another-look` to create a second preview. Keep this private folder out of deployments. The public offline preview and `dist` stay separate.

## Artwork and license

The [companion reel](https://loie-ui.github.io/loie-ui/#/welcome/companions) shows 11 companions in Classic and Chibi editions. Select a portrait to jump to an eight-second chapter. [Credits and terms](NOTICE.md#companions) are separate from the catalog of downloadable packs.

Xiaobaici and her motion sheets are part of the website. The [artwork license](XIAOBAICI-LICENSE.md) permits integration in paid products and free sharing of credited adaptations. Separate sales require permission. The UI package ships a CSS companion and supports your own authorized artwork. [MIT](LICENSE) covers the original software and documentation. See [notices](NOTICE.md), [contributing](CONTRIBUTING.md) and [security reports via public Issues](SECURITY.md).
