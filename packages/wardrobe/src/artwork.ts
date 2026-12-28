import { useEffect, useMemo, useState } from 'react'
import {
  defaultCompanionVariant,
  useMediaQuery,
  type CompanionSkin,
  type CompanionPixelSkin,
  type CompanionTrack,
  type MotionName,
} from '@loie-ui/react'
import type { WardrobeLook, WardrobeArtwork } from './types'

// Only trusted application assets can supply paths, never the imported data.
// A partial HD set must not add actions or an armor slot to the installed pack.
function track(
  source: CompanionTrack | undefined,
  allowed: CompanionPixelSkin['motion'],
  variant: 'classic' | 'chibi',
) {
  if (!source || !allowed?.[variant]) return
  const result: CompanionTrack = {}
  for (const name of Object.keys(source) as MotionName[]) {
    if (Object.hasOwn(allowed[variant], name) && allowed[variant]?.[name] && source[name])
      result[name] = source[name]
  }
  return result.idle ? result : undefined
}

const localPath = /^\.\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.png$/
type Check = { source: string; fingerprint: string; ok: boolean }

/** Resolve a verified companion against an optional host-owned HD map.
 * A missing profile, unreadable still, disabled motion or different digest
 * always falls back to the installed pixels. No external network locations.
 */
export function useWardrobeSkin(
  look: WardrobeLook,
  artwork?: WardrobeArtwork,
  active = true,
): CompanionPixelSkin | CompanionSkin | undefined {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const pet = look.restoring || look.companionMode === 'off' ? undefined : look.companion
  const key = look.companionFingerprint
  const variant = look.variant ?? defaultCompanionVariant(pet)
  const profile =
    pet && active && !reduced && look.motion === true && key && /^[0-9a-f]{64}$/.test(key)
      ? artwork?.get(key)
      : undefined
  const candidate = useMemo(() => {
    if (!pet || !profile || !localPath.test(profile[variant])) return
    const current = track(profile.motion?.[variant], pet.motion, variant)
    if (!current) return
    return {
      name: pet.name,
      classic: profile.classic,
      chibi: profile.chibi,
      mecha: pet.mecha ? profile.mecha : undefined,
      mechaChibi: pet.mechaChibi ? profile.mechaChibi : undefined,
      pixelFallback: pet,
      motion: { [variant]: current },
    } satisfies CompanionSkin
  }, [pet, profile, variant])
  const source = candidate?.[variant]
  const [checked, check] = useState<Check>()
  useEffect(() => {
    if (!source || !key) return
    // Inherited documents such as about:srcdoc have no local asset root.
    if (
      !['http:', 'https:', 'file:'].includes(document.location.protocol) ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    )
      return
    let url: URL
    try {
      url = new URL(source, document.location.href)
      if (url.href !== new URL(source, document.baseURI).href) return
    } catch {
      return
    }
    const img = new Image()
    let live = true
    const finish = (ok: boolean) => {
      if (live) check({ source, fingerprint: key, ok })
    }
    img.onload = () =>
      finish(
        img.naturalWidth > 0 &&
          img.naturalWidth <= 1024 &&
          img.naturalHeight > 0 &&
          img.naturalHeight <= 1024,
      )
    img.onerror = () => finish(false)
    img.referrerPolicy = 'no-referrer'
    img.src = url.href
    return () => {
      live = false
      img.onload = null
      img.onerror = null
      // Detached preloads need the same release as the atlas player.
      // Removing the attribute retained each Image in Chromium 158.
      img.src = ''
    }
  }, [source, key])
  if (!candidate || !checked || checked.source !== source || checked.fingerprint !== key || !checked.ok)
    return pet
  return candidate
}
