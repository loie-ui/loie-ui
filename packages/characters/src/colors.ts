import { record, requirePack } from './guards'
import type { ColorPalette } from './types'

const keys = [
  'bg',
  'surface',
  'text',
  'muted',
  'line',
  'soft',
  'primary',
  'on-primary',
  'success',
  'danger',
  'focus',
  'accent',
  'gold',
] as const satisfies readonly (keyof ColorPalette)[]

function measure(hex: string) {
  const rgb = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
  const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return { luma: 0.2126 * r + 0.7152 * g + 0.0722 * b, vivid: hue(rgb) }
}

// Keep the authoring tool's narrow vivid red/blue heuristic separate from
// contrast. A saturated text pair can pass a luminance test and still shimmer.
function hue([r, g, b]: number[]) {
  const high = Math.max(r, g, b)
  const span = high - Math.min(r, g, b)
  if (span < 80 / 255 || span / high < 0.72) return
  if (high === r && Math.abs(g - b) <= span * 0.25) return 'red'
  if (high === b && (r - g) / span >= -0.5 && (r - g) / span <= 0.25) return 'blue'
}

export function palette(input: unknown, mode: 'light' | 'dark'): ColorPalette {
  const path = 'appearance.' + mode
  const raw = record(input, keys, path)
  const result = {} as ColorPalette
  const colors = {} as Record<keyof ColorPalette, ReturnType<typeof measure>>
  for (const key of keys) {
    const value = raw[key]
    requirePack(
      typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value),
      'COLOR',
      path + '.' + key,
      'Expected #RRGGBB',
    )
    result[key] = value
    colors[key] = measure(value)
  }
  function pair(ink: keyof ColorPalette, fill: keyof ColorPalette) {
    const a = colors[ink],
      b = colors[fill]
    const field = path + '.' + ink + '/' + fill
    const ratio = (Math.max(a.luma, b.luma) + 0.05) / (Math.min(a.luma, b.luma) + 0.05)
    requirePack(
      ratio >= (ink === 'focus' ? 3 : 4.5),
      'CONTRAST',
      field,
      'Insufficient foreground contrast',
    )
    if ((ink === 'text' || ink === 'muted') && fill !== 'soft')
      requirePack(
        a.luma < b.luma === (mode === 'light'),
        'POLARITY',
        field,
        'Reading colors do not match this mode',
      )
    if (ink !== 'focus' && a.vivid && b.vivid)
      requirePack(a.vivid === b.vivid, 'VIVID_PAIR', field, 'Avoid vivid red and blue text pairs')
  }
  for (const ink of ['text', 'muted', 'success', 'danger', 'focus'] as const)
    for (const fill of ['surface', 'bg', 'soft'] as const) pair(ink, fill)
  pair('on-primary', 'primary')
  return result
}
