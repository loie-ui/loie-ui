# Import character packs and recover from errors

Add a compatible @loie-ui/characters package to the React project. Built-in themes work without it. A pack supplies visuals and assets. Keep interactions, permissions and business data in the host.

Use the optional [CharacterWardrobe](./wardrobe.md) for a ready-made interface. The following example is for apps building their own controls.

## Preview and apply

1. Create one collection per session. Pass a user-selected .aur file (up to 16 MiB) to prepareInstall. Display identity, version, fingerprint and compatibility warnings. Never interpret pack bytes as CSS, React props or executable code.

2. Invoke the returned confirm() on explicit confirmation, then read look with await library.current(). Keep the existing UI on failure. If installation succeeded but reading failed, retry the read only.

3. Pass look to Workspace without replacing the existing workspace or its drafts. Keep the app key stable. A companion can follow, be selected independently or stay off. Colour-only packs mount no pet. Call library.close() when the owner unmounts.

```tsx
import { ThemeProvider, DeskCompanion } from '@loie-ui/react'
import {
  createCharacterCollection,
  type CharacterCollection,
} from '@loie-ui/characters/collection'
import { themeFromManifest, toCharacterSkin } from '@loie-ui/characters/theme'
import '@loie-ui/react/style.css'
import '@loie-ui/themes/style.css'

export function createLibrary(accountNamespace: string) {
  return createCharacterCollection({ storage: 'memory', namespace: accountNamespace })
}

export async function prepareInstall(library: CharacterCollection, file: File) {
  const preview = await library.inspectFile(file)
  const { items, unavailable } = await library.catalog()
  if (unavailable.some((item) => item.key === preview.key)) {
    throw new Error('Review the unavailable copy first')
  }
  const previous = items.find((item) => item.key === preview.key)
  return {
    key: preview.key,
    version: preview.content.manifest.version,
    warnings: preview.content.warnings,
    fingerprint: preview.fingerprint,
    confirm: () =>
      library.install(preview.bytes, {
        expectedFingerprint: preview.fingerprint,
        expectedCurrent: previous?.fingerprint ?? null,
        apply: true,
      }),
  }
}

type Look = Awaited<ReturnType<CharacterCollection['current']>>
export function Workspace({ look, children }: { look: Look; children: React.ReactNode }) {
  const pack = look.manifest && themeFromManifest(look.manifest)
  const skin = look.companion && toCharacterSkin(look.companion.content)
  return (
    <ThemeProvider pack={pack}>
      {children}
      {skin && <DeskCompanion skin={skin} />}
    </ThemeProvider>
  )
}
```

## Keep this session’s look

Memory collections are lost on reload. Use a separate host-assigned namespace per account. On explicit consent, call `const saved = await library.saveToBrowser()` to save the installed packs, backups and selection together. To include a confirmed preview in this transaction, pass bytes, apply, expectedFingerprint and expectedCurrent to saveToBrowser and skip the separate install. If the browser collection differs, keep both and let the user choose.

After saving, call `await saved.view()` for current and catalog from one revision. Switch collections and close the original only after a successful read. If it fails, keep this page and retry only the read. The host remembers whether to restore the collection with the same namespace and indexeddb on reload. Ask again before playing motion. Report an unreadable catalog separately from an empty one.

Offer restore only when the record has both `canRollback` and `previousFingerprint`. Show the active and backup versions and capture the key and both digests from that record. After confirmation, call `rollback(key, fingerprint, previousFingerprint)` with those captured values. On `STALE`, refresh and ask for confirmation again.

For parsing alone, use decodeCharacterPack. For reviewed entries on the same origin, use previewDirectoryRelease from @loie-ui/characters/directory. A digest identifies content. Verify the publisher and licence separately.

## Errors and recovery

Choose a message by error.code. CharacterPackError also provides field. Show the cause and next step to users. Keep raw codes in diagnostics. On unknown errors, preserve the workspace and ask the user to check the source and version.

[character-errors.json](../character-errors.json) · [ThemeProvider](./ThemeProvider.md) · [DeskCompanion](./DeskCompanion.md)

### File and palette

| Code | Cause | Recovery |
| --- | --- | --- |
| `MAGIC` | Unknown file header or container version. | Select the .aur file and check the reader version with the author. |
| `FORMAT` | Unexpected manifest format. | Export with a compatible character pack writer. |
| `SCHEMA` | Unsupported manifest schema for this content. | Check the reader and the schema required for the features in use. |
| `CHECKSUM` | The checksum does not match. | Stop the import and obtain a fresh copy from a trusted source. |
| `LENGTH` | Truncated file or extra bytes. | Check the file length and download the complete file. |
| `SIZE` | Invalid file, manifest or buffer size. | Keep each file within 16 MiB. Reduce assets and use an unshared buffer. |
| `CRYPTO` | The environment could not verify the digest. | Keep the file and check secure context and digest support. Changing origin may require a fresh import. |
| `UTF8` | Manifest is not valid UTF-8. | Export the manifest as UTF-8. |
| `JSON` | Malformed JSON or unsupported JSON value. | Check the manifest structure and export again. |
| `DEPTH` | The manifest is nested too deeply. | Remove nesting outside the supported schema. |
| `DUPLICATE` | The manifest contains duplicate fields. | Keep each property once per object. |
| `FIELDS` | Unexpected, missing or invalid field. | Check the object at field and use only supported data properties. |
| `ARRAY` | Invalid list shape or length. | Check the number of entries and remove array holes. |
| `ENUM` | Unsupported option. | Use a value from the current type. |
| `ID` | Invalid publisher or pack ID. | Check identifier format and reserved names. |
| `VERSION` | Invalid content version. | Use a three-part numeric version such as 1.0.0. |
| `TEXT` | Invalid display characters, length or language pair. | Correct the field text and bilingual names. |
| `REQUIRED` | A required capability is unknown. | Upgrade the reader or request a compatible export. |
| `CAPABILITY` | Capability declarations are missing, duplicated or inconsistent. | Compare required and optional capabilities with the actual assets. |
| `SLOTS` | Asset slots disagree with the declared features. | Check paired assets for both variants and their dependencies. |
| `COLOR` | Invalid colour format. | Use six-digit hexadecimal colours in #RRGGBB form. |
| `CONTRAST` | Insufficient colour contrast. | Adjust both colours. Meet 4.5:1 for normal text and 3:1 for focus. |
| `POLARITY` | Text polarity does not match the mode. | Use darker text for light mode and lighter text for dark mode. |
| `VIVID_PAIR` | Saturated red and blue compete for attention. | Reduce saturation and inspect the rendered text and background. |
| `RADIUS` | Radius is outside the supported range. | Use an integer between 2 and 20 pixels. |
| `DIMENSIONS` | Invalid image or clip dimensions. | Check width, height and total pixels against the reader limits. |
| `PIXELS` | Invalid pixel data. | Check RGBA channels and byte length. |
| `TRANSPARENT` | A portrait or frame is fully transparent. | Verify that every frame has visible content. |
| `MOTION_IDLE` | A motion track is missing its idle clip. | Provide idle for every track or remove empty tracks. |
| `MOTION_TIMING` | Invalid frame count or playback rate. | Adjust frames and fps to the clip limits. |
| `MOTION_PALETTE` | Invalid motion palette. | Check palette layout and the transparent entry. |
| `MOTION_INDICES` | Invalid indexed frame data. | Check frame count, dimensions and indices. |

### Local collection

| Code | Cause | Recovery |
| --- | --- | --- |
| `STORAGE_UNAVAILABLE` | Storage is unavailable. | Check permissions and free space. Keep the original file and retry reading. |
| `STORAGE_INVALID` | Invalid storage options or catalog. | Check the storage options. Transfer only from memory. For an invalid catalog, preserve the originals and check backups. |
| `BROWSER_CONFLICT` | The browser already holds different packs, backups or selections. Nothing was replaced. | Keep this page open. Export the session packs and review the browser collection separately. |
| `LIMIT` | A collection or pending input limit was reached. | Wait for current work to finish and check collection size and count. |
| `STALE` | Content or selection changed since preview. | Reload the catalog and preview again before asking for confirmation. |
| `VERSION_CONFLICT` | The installed version has different bytes. | Compare source and digest. Request a new release from the author. |
| `DOWNGRADE` | The requested version is older than the installed one. | Check whether rollback is available and ask before reverting. |
| `NOT_FOUND` | The requested record is missing. | Reload the list and verify publisher/id. |
| `NO_COMPANION` | This pack has no usable companion. | Use colours only, disable the companion or choose another skin. |
| `NO_ROLLBACK` | There is no usable previous version. | Keep the current version and verify other backups. |
| `REVOKED` | The host has revoked this digest. | Stop activation and request an approved release. |
| `CLOSED` | The collection is closed. | Create a collection for the new session. |

### Same-origin catalog

| Code | Cause | Recovery |
| --- | --- | --- |
| `CANCELLED` | The preview was cancelled. | Keep the current theme and wait for another request. |
| `DIRECTORY_ENTRY` | Invalid catalog entry or timeout. | Check release, bytes, fingerprint and timeout. |
| `DIRECTORY_CONTEXT` | The current origin cannot preview catalog files. | Check secure context and same-origin hosting. |
| `DIRECTORY_UNAVAILABLE` | Pack unavailable from this site. | Check deployment and response status. Keep the current theme. |
| `DIRECTORY_LENGTH` | Downloaded size differs from the catalog. | Stop the import and compare the catalog with the file. |
| `DIRECTORY_TIMEOUT` | Catalog download timed out. | Check connectivity. Retry the preview on request. |
| `DIRECTORY_CHANGED` | Downloaded content does not match the pinned release. | Stop installation and verify the catalog and digest. |
