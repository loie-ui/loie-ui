import type { ComponentType } from 'react'
import type { CharacterCollection, CharacterPreview } from '@loie-ui/characters/collection'
import type { CompanionPixelSkin, CompanionSkin, ThemeName, ThemePack } from '@loie-ui/react'

/** Local PNGs chosen by the host for exact verified file fingerprints. */
export type WardrobeArtwork = ReadonlyMap<
  string,
  Pick<CompanionSkin, 'classic' | 'chibi' | 'mecha' | 'mechaChibi' | 'motion'>
>

/** Pass the theme to an existing provider. The host chooses where to render a companion. */
export interface WardrobeLook {
  pack?: ThemePack
  companion?: CompanionPixelSkin
  /** The verified selection. Only 'follow' may fall back to a host mascot. */
  companionMode?: 'follow' | 'pinned' | 'off'
  /** SHA-256 of the applied companion, independent of the active palette. */
  companionFingerprint?: string
  /** Wait for restoration before showing the default companion. */
  restoring?: boolean
  motion?: boolean
  variant?: 'chibi' | 'classic'
}

export interface WardrobeSample<T extends Uint8Array | Blob = Uint8Array> {
  id: string
  name: readonly [string, string]
  theme?: ThemeName
  /** Keep the source and rights notice when the shortcut opens a user file. */
  source?: 'sample' | 'file'
  /** Trusted application function. Return a Blob for large, immutable samples.
   * Both representations still go through the bounded collection reader. */
  load: (signal: AbortSignal) => Promise<T>
}

/** Optional host-owned catalog. The preview loader cannot install or remove a pack. */
export interface WardrobeCatalogProps {
  disabled: boolean
  selected?: string
  preview: (
    load: (
      reader: Pick<CharacterCollection, 'inspectFile'>,
      signal: AbortSignal,
    ) => Promise<CharacterPreview>,
    trigger: HTMLButtonElement,
  ) => void
}

export interface CharacterWardrobeProps {
  /** Choose a different stable, opaque namespace for every application and account. */
  namespace: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onApply: (look: WardrobeLook) => void
  /** Optional localized host name for the fallback companion and reset action. */
  defaultCompanionName?: string
  /** Optional pre-reviewed HD assets for the preview. Never read this map from a pack. */
  artwork?: WardrobeArtwork
  /** Change this value to return to the application's own theme. */
  resetKey?: string | number
  /** Optional legacy preference key, unique to this namespace. Never supplied by a pack. */
  preferenceKey?: string
  revokedFingerprints?: readonly string[]
  /** The drawer uses a separate, trusted, neutral theme by default. */
  drawerTheme?: ThemeName
  samples?: readonly WardrobeSample<Uint8Array | Blob>[]
  catalog?: ComponentType<WardrobeCatalogProps>
  /** A host entry identifier. Does not trigger a download. */
  selectedEntry?: string
}
