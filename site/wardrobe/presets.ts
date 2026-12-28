import { themes, type Palette } from '@loie-ui/themes'
import {
  CharacterPackError,
  encodeCharacterPack,
  type CharacterContent,
  type ColorPalette,
} from '@loie-ui/characters'

export const choices = [
  { id: 'sunset', name: ['暖阳', 'Sunset'], theme: 'amber', motif: 'spark', pet: false },
  { id: 'grove', name: ['松林', 'Grove'], theme: 'verdant', motif: 'leaf', pet: false },
  { id: 'harbour', name: ['蓝港', 'Harbour'], theme: 'tide', motif: 'wave', pet: false },
] as const

function colors(palette: Palette): ColorPalette {
  const colors = Object.fromEntries(
    Object.entries(palette)
      .filter(([key]) => key !== 'radius')
      .map(([key, hex]) => [
        key,
        hex.length === 4
          ? '#' +
            hex
              .slice(1)
              .split('')
              .map((c: string) => c + c)
              .join('')
          : hex,
      ]),
  )
  return colors as unknown as ColorPalette
}

// The caller supplies only the two already verified portrait slots. Palette
// samples remain pure and work without a browser, network or image decoder.
export function samplePack(preset: (typeof choices)[number], assets?: CharacterContent['assets']) {
  if (preset.pet && !(assets?.chibi && assets.classic))
    throw new CharacterPackError('DIRECTORY_UNAVAILABLE', 'sample', 'Missing sample portraits')
  const base = themes[preset.theme]
  return encodeCharacterPack({
    manifest: {
      format: 'aurelia.character',
      schema: { major: 1, minor: 0 },
      publisher: 'loie-example',
      id: preset.id,
      // Keep the palette-only samples byte-stable for existing installations.
      version: preset.pet ? '1.2.0' : '1.0.0',
      name: [...preset.name],
      author: 'Loie UI contributors',
      license: 'private-preview',
      required: ['palette.v1'],
      optional: preset.pet ? ['portrait.v1'] : [],
      appearance: {
        light: colors(base.light),
        dark: colors(base.dark),
        radiusPx: Number.parseInt(base.light.radius, 10),
        motif: preset.motif,
      },
    },
    assets: preset.pet && assets ? { chibi: assets.chibi, classic: assets.classic } : {},
  })
}
