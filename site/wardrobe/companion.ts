import type { WardrobeLook } from '@loie-ui/wardrobe'
import poses from './framing.json'

type Frame = 'full' | 'half' | 'original'
const fullFiles = new Set<string>(Object.values(poses))
// These are host-reviewed complete files. Neither a matching display name,
// a publisher/id string nor a "-half" suffix authorizes a different file.
export function verifiedFrame(fingerprint?: string): Frame {
  if (!fingerprint) return 'original'
  if (Object.hasOwn(poses, fingerprint)) return 'half'
  return fullFiles.has(fingerprint) ? 'full' : 'original'
}

/** Only the reviewed matching pair can share a portrait and its HD sheets. */
export function isFramePair(half: string, full: string) {
  return Object.hasOwn(poses, half) && poses[half as keyof typeof poses] === full
}

export function companionPlacement(look: WardrobeLook, route: string, view?: string) {
  if (
    look.restoring ||
    look.companionMode === 'off' ||
    route === 'pets' ||
    (route === 'components' && view === 'DeskCompanion')
  )
    return 'none'
  if (!look.companion) return look.companionMode === 'pinned' ? 'none' : 'default'
  // On the landing page the host owns a bounded preview with no business
  // actions. Unreviewed files use a separate, non-overlapping lane elsewhere.
  if (route === 'welcome' || verifiedFrame(look.companionFingerprint) !== 'original') return 'corner'
  return 'lane'
}
