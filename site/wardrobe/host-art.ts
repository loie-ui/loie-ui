import type { CompanionTrack, CompanionVariant, MotionName } from '@loie-ui/react'
import type { WardrobeArtwork } from '@loie-ui/wardrobe'
import { IDLE_ACTIONS, REACTION_ACTIONS, REPERTOIRE_ACTIONS, ROUTINE_ACTIONS } from '@loie-ui/characters'
import { siteArt } from '../cast/roles'
import { isFramePair } from './companion'

// This optional offline host supplies art next to, never inside, an imported
// package. All file names and layout constants here belong to the host.
function sheets(variant: CompanionVariant): CompanionTrack {
  const motion: CompanionTrack = {}
  const put = (name: MotionName, columns = 8, rows = 6, fps = 18) => {
    motion[name] = {
      src: './companion-hd/' + variant + '-' + name + '.png',
      columns,
      rows,
      frames: columns * rows,
      fps,
    }
  }
  // Match the release's 48-frame masters. The transport keeps fewer
  // frames at a lower fps but each slot has the same wall-clock duration.
  for (const name of ['idle', 'lift', 'tug', 'peek', 'hearing', ...IDLE_ACTIONS] as const)
    put(name, 8, 6, 12)
  for (const name of [
    'hello',
    'invalid',
    'disabled',
    'saved',
    ...REPERTOIRE_ACTIONS,
    ...REACTION_ACTIONS,
  ] as const)
    put(name)
  for (const name of ['sidestep', ...ROUTINE_ACTIONS] as const) put(name, 8, 6, 16)
  put('guard', 6, 5, 9)
  put('equip', 6, 4)
  put('sleep', 2, 1, 8)
  return motion
}
function profiles(): WardrobeArtwork | undefined {
  if (typeof document === 'undefined' || document.location.protocol !== 'file:') return
  const ids = document
    .querySelector<HTMLMetaElement>('head > meta[name="loie-host-art"]')
    ?.content.split(' ')
  if (!ids || ids.length !== 2 || !isFramePair(ids[0], ids[1])) return
  const local = document.querySelector<HTMLScriptElement>(
    'script#loie-local-pack[type="application/octet-stream"]',
  )
  if (!local || local.dataset.fingerprint !== ids[0]) return
  const art = {
    classic: './companion-hd/classic.png',
    chibi: './companion-hd/chibi.png',
    mecha: './companion-hd/mecha.png',
    mechaChibi: './companion-hd/mecha-chibi.png',
    motion: { classic: sheets('classic'), chibi: sheets('chibi') },
  }
  return new Map(ids.map((key) => [key, art]))
}
export const hostArt: WardrobeArtwork = new Map([...siteArt, ...(profiles() ?? [])])
