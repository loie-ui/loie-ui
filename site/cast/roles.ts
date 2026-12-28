import { createContext, useContext } from 'react'
import type { CompanionSkin, CompanionTrack, ThemeName, CompanionVariant } from '@loie-ui/react'
import type { WardrobeLook, WardrobeArtwork } from '@loie-ui/wardrobe'
import { themeFromManifest } from '@loie-ui/characters/theme'
import type { CharacterManifest } from '@loie-ui/characters'
import records from './roster.json'

// Static site copy is built from the released half-portrait manifests. File
// imports can never extend this table or supply an artwork URL.
export type Role = (typeof records)[number]
export type HostSkin = CompanionSkin & { id: string }
export type SiteLook = WardrobeLook & { demo?: HostSkin }
export const roles: readonly Role[] = records
export const featured = roles.filter((r) => r.star)
const identities = new Map(roles.map((r) => [r.id, r]))
const fingerprints = new Map(
  roles.flatMap(
    (r) =>
      [
        [r.half, r],
        [r.full, r],
      ] as const,
  ),
)
export const entryFor = (id?: string) => (id ? identities.get(id) : undefined)
export const roleForFile = (hash?: string) => (hash ? fingerprints.get(hash) : undefined)
export const primary = roles[0]
const seals: Partial<Record<ThemeName, string>> = {
  clover: 'klee',
  lyre: 'venti',
  amber: 'zhongli',
  cloudbell: 'ganyu',
  sakura: 'ayaka-jk',
  verdant: 'nahida',
  thunder: 'keqing',
  tide: 'furina',
  glowpost: 'firefly-jk',
}
export const sealRole = (theme: ThemeName) => entryFor(seals[theme])
export const roleTheme = (role: Role) =>
  Object.keys(seals).find((k) => seals[k as ThemeName] === role.id) as ThemeName | undefined
export const sourceOf = (role: Role, kind: 'hero' | 'avatar') =>
  './cast/' + role.id + '-' + kind + '.webp'
export const labelOf = (role: Role, en: boolean) => role.name[Number(en)]
export function shortName(role: Role, en: boolean) {
  if (role.id === 'ayaka-jk') return en ? 'Ayaka' : '绫华'
  if (role.id === 'asuka') return en ? 'Asuka' : '明日香'
  if (role.id === 'baiyuekui-tee') return en ? 'Bai · Tee' : '白月魁 · 短袖'
  return labelOf(role, en).split(' · ')[0]
}
export const quickActions = [
  'idle',
  'hello',
  'saved',
  'invalid',
  'disabled',
  'typing',
  'peek',
  'lift',
  'tug',
  'password',
  'error',
  'warning',
  'success',
  'info',
  'loading',
  'empty',
  'copied',
  'upload',
  'download',
] as const
function buildArtwork(role: Role) {
  const path = './cast/' + role.id + '-'
  const sheets = (variant: CompanionVariant) => {
    const result: CompanionTrack = {}
    for (const name of quickActions) {
      result[name] = {
        src: path + variant + '-' + name + '.png',
        columns: 8,
        rows: 6,
        frames: 48,
        fps: ['idle', 'peek', 'lift', 'tug'].includes(name) ? 12 : 18,
      }
    }
    return result
  }
  const armored =
    role.manifest.optional.includes('armor.v1') || role.manifest.required.includes('armor.v1')
  return {
    classic: path + 'classic.png',
    chibi: path + 'chibi.png',
    ...(armored ? { mecha: path + 'mecha.png', mechaChibi: path + 'mecha-chibi.png' } : {}),
    motion: role.animated ? { classic: sheets('classic'), chibi: sheets('chibi') } : undefined,
  }
}
// Do not use an HD half portrait for the full-body file. The consumer hook
// checks permission and falls back to the installed frames for all other slots.
export const siteArt: WardrobeArtwork = new Map(roles.map((role) => [role.half, buildArtwork(role)]))
export function rolePalette(role: Role) {
  return themeFromManifest(role.manifest as CharacterManifest)
}
export function demoSkin(role: Role, en: boolean): HostSkin {
  return { id: 'demo-' + role.half, name: labelOf(role, en), ...siteArt.get(role.half)! }
}
type CastState = {
  selected?: Role
  choose: (role: Role) => void
  browse: () => void
  style: CompanionVariant
  changeStyle: (style: CompanionVariant) => void
  fixed: boolean
  off: boolean
}
export const CastContext = createContext<CastState | null>(null)
export function useCast() {
  const cast = useContext(CastContext)
  if (!cast) throw new Error('Missing site character context')
  return cast
}
