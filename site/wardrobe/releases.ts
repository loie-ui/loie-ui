import { CharacterPackError } from '@loie-ui/characters'
import { previewDirectoryRelease } from '@loie-ui/characters/directory'
import type { CharacterCollection } from '@loie-ui/characters/collection'
import registry from './releases.json'

declare const __AU_OFFLINE_RELEASES__: Record<string, string> | undefined
export type Release = {
  key: string
  version: string
  name: string[]
  summary: string[]
  hasPet: boolean
  swatches: string[]
  bytes: number
  fingerprint: string
  offline?: boolean
}
const revoked = new Set<string>(registry.revoked)
export const bundled = typeof __AU_OFFLINE_RELEASES__ !== 'undefined'
export const releases = (registry.entries as Release[]).filter(
  (entry) =>
    !revoked.has(entry.fingerprint) && !(bundled && 'offline' in entry && entry.offline === false),
)

export async function reviewEntry(
  repo: Pick<CharacterCollection, 'inspectFile'>,
  entry: Release,
  signal: AbortSignal,
) {
  if (signal.aborted) throw new CharacterPackError('CANCELLED', 'directory', 'Cancelled')
  if (!releases.includes(entry))
    throw new CharacterPackError('DIRECTORY_ENTRY', 'directory', 'Unavailable')
  if (!bundled) return previewDirectoryRelease(repo, entry, { signal })
  const raw =
    typeof __AU_OFFLINE_RELEASES__ !== 'undefined' && __AU_OFFLINE_RELEASES__?.[entry.fingerprint]
  if (!raw || raw.length !== Math.ceil(entry.bytes / 3) * 4)
    throw new CharacterPackError('DIRECTORY_UNAVAILABLE', 'directory', 'Offline copy unavailable')
  const bytes = new Uint8Array(entry.bytes)
  let offset = 0
  // Work on complete base64 groups without an intermediate array of
  // millions of JS strings. The host has already limited the whole shelf.
  for (let start = 0; start < raw.length; start += 32768) {
    const chunk = atob(raw.slice(start, start + 32768))
    if (offset + chunk.length > bytes.length)
      throw new CharacterPackError('DIRECTORY_LENGTH', 'directory', 'Invalid size')
    for (let i = 0; i < chunk.length; i++) bytes[offset++] = chunk.charCodeAt(i)
  }
  if (offset !== bytes.length) throw new CharacterPackError('DIRECTORY_LENGTH', 'directory', 'Incomplete')
  const item = await repo.inspectFile(new Blob([bytes]))
  if (signal.aborted) throw new CharacterPackError('CANCELLED', 'directory', 'Cancelled')
  if (
    item.fingerprint !== entry.fingerprint ||
    item.key !== entry.key ||
    item.content.manifest.version !== entry.version ||
    item.bytes.byteLength !== entry.bytes
  )
    throw new CharacterPackError('DIRECTORY_CHANGED', 'directory', 'Offline copy changed')
  return item
}
