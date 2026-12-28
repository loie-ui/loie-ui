# My tasks

[简体中文](README.md)

A small React workspace for adding tasks, checking them off, filtering the list and deleting items. Undo restores the previous list. It starts empty and requires no account or backend.

**Quick preview** — Extract the ZIP and open `preview.html` directly. It does not need a server. For local files, storage behavior varies by browser. Use the project below if saving is unavailable. The preview is a snapshot of this build and does not update when you edit the source.

## Run

Use Node.js 22.12+ and npm. Extract the example to its own directory. Keep both local packages next to `package.json`.

- `loie-ui-react-1.0.0.tgz`
- `loie-ui-themes-1.0.0.tgz`

If you copied this folder from source, supply the two archives from the matching build. The first install may need internet access for React, Vite and other dependencies.

```sh
npm install
npm run dev
```

Open the local address printed in the terminal. Add a task with Enter, check it off and switch to the Done filter. Start typing another task. Change the theme, color mode or language and check that the list, filter and draft stay intact.

Run `npm run build` to check types and build the static site. Use `npm run preview` to serve it. A different preview port has separate browser storage.

## Use in an existing React app

Install the same package versions. Copy [Workbench.tsx](Workbench.tsx) and [workbench.css](workbench.css) into the same folder. Render `<Workbench />` under your existing `ThemeProvider`. Import each stylesheet once at the app entry.

```tsx
import { ThemeProvider } from '@loie-ui/react'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import Workbench from './Workbench'

export default function App() {
  return (
    <ThemeProvider locale="en-US" mode="system">
      <Workbench />
    </ThemeProvider>
  )
}
```

See [main.tsx](main.tsx) for the standalone appearance controls. Keep the component in place with the same key when changing themes.

## Storage

- Submitted tasks stay in this browser's local storage under `loie.personal-workbench.tasks.v1`. The app never uploads them. Other pages on the same origin in this browser profile can access these tasks. Avoid storing sensitive information.
- The draft, filter and undo history last until you leave or refresh the page.
- If reading fails, retry or use a temporary list in this tab. If a save fails, keep the page open, restore storage permission or space and click Retry saving.
- If a change from another tab is detected before a save, this tab pauses writes. Copy anything you need before refreshing. The example does not merge concurrent edits.
