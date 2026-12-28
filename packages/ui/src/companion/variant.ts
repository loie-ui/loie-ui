import { validSheet } from './atlas'
import { motionNames, portraitPath } from './media'
import { hasIndexedIdle, isPixelSkin, selectPixels, type CompanionPixelSkin } from './pixels'
import type { CompanionSkin, CompanionVariant } from './index'
import type { CompanionActionSet } from './performance'

function hasSheets(set: unknown, variant: CompanionVariant, builtIn: boolean) {
  if (!set || typeof set !== 'object') return false
  const slots = Object.getOwnPropertyDescriptor(set, variant)?.value
  if (!slots || typeof slots !== 'object') return false
  const usable = (key: string) =>
    !!validSheet(Object.getOwnPropertyDescriptor(slots, key)?.value, builtIn)
  // Official tracks have idle. Manual-only local collections can use a
  // different slot. Stop at the first usable one without reading getters.
  if (usable('idle')) return true
  for (const name in slots) {
    if (
      builtIn &&
      (!name || name.length > 96 || ['constructor', '__proto__', 'prototype', 'routine'].includes(name))
    )
      continue
    if (!builtIn && !motionNames.some((slot) => slot === name)) continue
    if (usable(name)) return true
  }
  return false
}

/** Pick one complete style when no preference was supplied. This does not grant motion consent. */
export function defaultCompanionVariant(
  skin?: CompanionSkin | CompanionPixelSkin,
  actionSet?: CompanionActionSet,
): CompanionVariant {
  if (skin === undefined && !actionSet) return 'classic'
  if (isPixelSkin(skin)) {
    const classic = selectPixels(skin, false).base
    if (classic && hasIndexedIdle(skin, 'classic')) return 'classic'
    return selectPixels(skin, true).base && (!classic || hasIndexedIdle(skin, 'chibi'))
      ? 'chibi'
      : 'classic'
  }
  const builtIn = skin === undefined
  const tracks = builtIn ? actionSet : skin && Object.getOwnPropertyDescriptor(skin, 'motion')?.value
  const classic = builtIn || !!portraitPath(skin?.classic)
  if (classic && hasSheets(tracks, 'classic', builtIn)) return 'classic'
  return (builtIn || portraitPath(skin?.chibi)) && (!classic || hasSheets(tracks, 'chibi', builtIn))
    ? 'chibi'
    : 'classic'
}
