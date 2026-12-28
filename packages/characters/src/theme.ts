import { checkManifest } from './manifest'
import { motionFeatures } from './motion'
import type { CharacterContent, CharacterManifest, PixelSlot } from './types'

// Drawing instructions are fixed host resources. The file only chooses a name.
// Keep this entry structurally compatible with ThemePack without pulling React
// or the UI runtime into an offline pack checker.
const drawings = {
  wing: {
    glyph:
      'M30 33Q14 30 18 17Q30 18 30 33ZM34 33Q34 18 46 17Q50 30 34 33ZM29 35Q26 46 19 40Q20 34 29 35ZM35 35Q38 46 45 40Q44 34 35 35ZM32 27L35 35L32 44L29 35Z',
    effect: 'firefly',
    nib: 'M0 -4L4 0L0 4L-4 0Z',
    trail: [145, 2, 2],
  },
  leaf: {
    glyph: 'M18 38Q17 20 46 17Q48 41 26 41L39 24L23 40L19 45L16 43Z',
    effect: 'leaf',
    nib: 'M-4 3Q-4 -5 5 -4Q5 4 -4 3Z',
    trail: [155, -2, 1],
  },
  spark: {
    glyph:
      'M32 14L37 26L49 31L37 36L32 48L27 36L15 31L27 26ZM44 17L45 20L48 21L45 22L44 25L43 22L40 21L43 20Z',
    effect: 'crystal',
    nib: 'M0 -5L1 -1L5 0L1 1L0 5L-1 1L-5 0L-1 -1Z',
    trail: [120, 0, 2],
  },
  wave: {
    glyph:
      'M16 30Q23 21 31 28Q40 35 47 24Q46 39 33 35Q22 28 16 36ZM18 39Q25 34 31 38Q36 42 43 39Q38 47 31 43Q25 39 18 42Z',
    effect: 'bubble',
    nib: 'M-4 -1Q0 -5 4 -1Q0 5 -4 -1Z',
    trail: [172, 3, 2],
  },
} as const

function checked(content: CharacterContent): CharacterManifest {
  const slots = new Set(Object.keys(content.assets) as PixelSlot[])
  return checkManifest(content.manifest, slots, motionFeatures(content.motion)).manifest
}

/** Use only after decoding. This adapter cannot fetch artwork or run a package. */
export function toCharacterTheme(content: CharacterContent) {
  return resolvedTheme(checked(content))
}

/** Build the visual theme from the validated metadata returned by current().
 * No portraits need to be retained by a palette-only host. */
export function themeFromManifest(data: CharacterManifest) {
  const declared = new Set([...data.required, ...data.optional])
  const slots = new Set<PixelSlot>()
  if (declared.has('portrait.v1')) {
    slots.add('chibi')
    slots.add('classic')
  }
  if (declared.has('armor.v1')) {
    slots.add('mecha')
    slots.add('mecha-chibi')
  }
  // The manifest here has already passed the wire reader. Without its slot
  // table, an optional marker alone cannot distinguish a legacy warning.
  const ambient = data.required.includes('ambient.v1')
  return resolvedTheme(
    checkManifest(data, slots, {
      motion: declared.has('motion.v1'),
      carry: declared.has('carry.v1'),
      repertoire: ambient ? declared.has('repertoire.v1') : data.required.includes('repertoire.v1'),
      ambient,
    }).manifest,
  )
}

function resolvedTheme({ id, publisher, name, appearance }: CharacterManifest) {
  const { light, dark, motif, radiusPx } = appearance
  const radius = radiusPx + 'px'
  const icon = drawings[motif]
  return {
    id: 'external--' + publisher + '--' + id,
    motif,
    labels: name,
    light: { ...light, radius },
    dark: { ...dark, radius },
    gem: [light.primary, light.text, dark.bg] as const,
    frame: 'M32 2L49 6L60 22L60 41L48 57L32 62L16 57L4 41L4 22L15 6Z',
    charm: 'M12 4H52V58L32 48L12 58Z',
    glyph: icon.glyph,
    effect: icon.effect,
    nib: icon.nib,
    trail: [...icon.trail] as const,
  }
}

/** The companion paints only typed pixels. No object URLs, remote sources or markup. */
export function toCharacterSkin(content: CharacterContent, locale = 'zh-CN') {
  const { id, publisher, version, name } = checked(content)
  const { chibi, classic, mecha, 'mecha-chibi': mechaChibi } = content.assets
  if (!chibi || !classic) return undefined
  return {
    kind: 'pixels' as const,
    id: publisher + '/' + id + '@' + version,
    name: name[/^zh(?:-|$)/i.test(locale) ? 0 : 1],
    chibi,
    classic,
    mecha,
    mechaChibi,
    ...(content.motion ? { motion: content.motion } : {}),
  }
}
