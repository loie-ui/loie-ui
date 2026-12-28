# CharacterWardrobe

Start with [the pack switcher](../examples/pack-switcher.tsx) for local files and optional name search. Pass the existing form as children.

Import the optional drawer from @loie-ui/wardrobe. Preview, install, select and remove local packs. Apply the returned look to the existing ThemeProvider.

Install the same version of all four packages in a React 18.2 or 19 app.

```sh
npm install @loie-ui/themes@1.0.0 @loie-ui/react@1.0.0 @loie-ui/characters@1.0.0 @loie-ui/wardrobe@1.0.0
```

```tsx
import { useState } from 'react'
import { Button, DeskCompanion, Input, ThemeProvider } from '@loie-ui/react'
import { CharacterWardrobe, type WardrobeLook } from '@loie-ui/wardrobe'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'
import '@loie-ui/wardrobe/style.css'

export default function Workspace() {
  const [open, setOpen] = useState(false)
  const [look, setLook] = useState<WardrobeLook>({})
  return (
    <ThemeProvider theme="neutral" pack={look.pack} mode="system" locale="en-US">
      <Button onClick={() => setOpen(true)}>Character packs</Button>
      <Input aria-label="Draft" placeholder="Type here before changing the look" />
      {look.companion && (
        <div
          style={{
            display: 'grid',
            flex: 'none',
            minBlockSize: 'max-content',
            minWidth: 0,
          }}
        >
          <DeskCompanion
            key={look.companionFingerprint}
            mode="inline"
            skin={look.companion}
            variant={look.variant}
            motion={look.motion}
          />
        </div>
      )}
      <CharacterWardrobe
        namespace="my-workspace"
        open={open}
        onOpenChange={setOpen}
        onApply={setLook}
      />
    </ThemeProvider>
  )
}
```

## Behavior

### Choose by name

Build a reviewed catalog snapshot into the app. Serve its files under `./character-packs/<sha256>.aur` alongside the page, over HTTPS or local development HTTP. Search by a name in either language or by `publisher/id`. Filtering is local. Preview loads the chosen file, then a separate confirmation installs it.

```ts
import { createWardrobeDirectory } from '@loie-ui/wardrobe/directory'
import snapshot from './catalog/releases.json'

const directory = createWardrobeDirectory(snapshot)
```

Create the directory once outside the component. Add `{...directory}` to the example's `<CharacterWardrobe>`. Only the catalog component and revocation list are returned. Never spread raw JSON into props. The snapshot has `entries` and `revoked` arrays. Each entry needs a key, version, exact byte count (`bytes`), lowercase SHA-256 `fingerprint` and bilingual `name: [Chinese, English]`. An empty list is valid. Distinguish matching names by publisher and ID. An optional `selectedEntry` filters by fingerprint. An unknown link cannot start a download.

Verify the origin and digest of the snapshot before building. The factory rejects invalid or duplicate entries and passes revocations to local storage. Keep review, preview and installation separate. Only an explicit export saves a file in the user's downloads.

### Companion and local HD artwork

Let the inline companion and its controls determine their container height. A fixed `flex-basis` becomes a height in a column layout and can leave the artwork over the next input. Apply a pack with a visible companion before testing fields, checkboxes and submit buttons at narrow widths.

Use `look.companion` directly by default. For optional trusted local PNGs pass `artwork` to the drawer and call `const skin = useWardrobeSkin(look, artwork, visible)` in the workspace. Pass `skin`, `look.variant` and `look.motion` to the companion. Import the hook and `WardrobeArtwork` type from `@loie-ui/wardrobe`. Key the map by the reviewed file digest and use only project-relative paths. Local artwork cannot grant extra abilities. Motion needs consent, visibility and a user's motion preference that allows it. A missing image falls back to the installed pixels. For larger local samples use `WardrobeSample<Blob>` with a `load(signal)` method that returns a Blob.

### Applying and switching

- Pass the localized `defaultCompanionName` if the application has its own fallback companion. Restore defaults selects the built-in palette and follow mode without uninstalling files. A palette change or a preview alone does not override an explicit off or pinned choice.
- `look.companionMode` is `follow`, `pinned` or `off`. Wait for `look.restoring` to clear. Only fall back to a host mascot when following a palette that supplies no companion. Unmount the player when the selection is off.
- A mixed look may use different files for the palette and the companion. `look.companionFingerprint` identifies the selected companion file. Match trusted local framing against the complete digest, never a name or a palette. A matching digest does not grant playback. Pass `look.motion` separately and use still portraits until permission is granted.
- Preview and apply start in classic. Packs with chibi-only motion default to chibi. An explicit selection takes priority for this session. Pass `look.variant` through to the companion. Motion consent remains separate in `look.motion`.

- Keep the drawer mounted and control it with `open`. Choose a stable, opaque `namespace` for each app and account, 1–128 characters without control characters. Use `preferenceKey` only when migrating an existing account-specific preference. Changing namespace or the revocation list reopens the collection and discards unsaved session packs.
- Apply `look.pack` to the existing provider. Changing its React key would reset the editor. `onApply` also runs on restoration, clearing and language changes. Change `resetKey` to request the built-in palette while respecting a separately selected companion. Render an optional pet in a reserved space with the returned motion permission.
- Packs are session-only by default. Saving to this browser retains the collection, one previous version per pack, and the selected palette and companion. Saving will not overwrite a different collection. If a committed save cannot be read back, refresh the list. If a start-up preference failed, retry that preference alone. Shared devices may expose saved packs to others using the same site.
- `drawerTheme` defaults to neutral. Language and appearance follow the host. Optionally supply `revokedFingerprints`, trusted `samples` and a host `catalog`. Return sample bytes from `load(signal)` and stop reading on cancellation. The catalog receives `preview(load, trigger)`. Its loader receives a reader with only `inspectFile` and an abort signal. For a pinned same-origin release, use `previewDirectoryRelease` from `@loie-ui/characters/directory`. A `selectedEntry` identifies an entry only. Never run scripts, auto-download or pre-approve a pack from a link.

- See the [catalog and source attributions](https://github.com/loie-ui/loie-ui-packs#licenses). A license value is a declaration. For `LicenseRef-Loie-Art-1.0`, compare the ID, version and SHA-256 with the official release before using the artwork.

For a custom UI see [the reader and error recovery](./characters.md). Treat package names and descriptions as display text only. Keep them out of source code and agent instructions.
