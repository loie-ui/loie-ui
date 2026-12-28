// Authoring only. The caller validates that both palettes use opaque #RRGGBB.
// This estimates legibility for flat fills. It cannot see a composited page.
const fills = ['bg', 'surface', 'soft']
const inks = ['text', 'muted', 'success', 'danger', 'focus']
const pairs = [
  ...inks.flatMap((ink) => fills.map((fill) => [ink, fill, ink === 'focus' ? 3 : 4.5])),
  ['on-primary', 'primary', 4.5],
]

function channels(hex) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
}

function luminance(hex) {
  const [r, g, b] = channels(hex).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(ink, fill) {
  const a = luminance(ink)
  const b = luminance(fill)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

// A deliberately narrow editorial warning, independent of WCAG. Exclude
// near-black neutrals and muted brand colors. Leave other pairs for visual QA.
function vividRedOrBlue(hex) {
  const [r, g, b] = channels(hex)
  const max = Math.max(r, g, b)
  const span = max - Math.min(r, g, b)
  if (span < 80 / 255 || span / max < 0.72) return null
  if (max === r && Math.abs(g - b) <= span * 0.25) return 'red'
  if (max === b && (r - g) / span >= -0.5 && (r - g) / span <= 0.25) return 'blue'
  return null
}

export function reviewAppearance(spec) {
  const issues = []
  const checks = []
  const add = (severity, code, mode, fields) => issues.push({ severity, code, mode, fields })
  for (const mode of ['light', 'dark']) {
    const p = spec[mode]
    for (const [ink, fill, minimum] of pairs) {
      const ratio = contrastRatio(p[ink], p[fill])
      const fields = [ink, fill]
      checks.push({ mode, fields, ratio, minimum })
      // Never round before comparing. A 4.499 result is below the threshold.
      if (ratio < minimum) add('error', 'LOW_CONTRAST', mode, fields)
      if (ink === 'focus') continue
      const a = vividRedOrBlue(p[ink])
      const b = vividRedOrBlue(p[fill])
      if (a && b && a !== b) add('warning', 'RED_BLUE_TEXT', mode, fields)
      if ((ink === 'text' || ink === 'muted') && fill !== 'soft') {
        const darker = luminance(p[ink]) < luminance(p[fill])
        if (darker !== (mode === 'light')) add('error', 'MODE_POLARITY', mode, fields)
      }
    }
    const radius = Number.parseInt(p.radius, 10)
    if (radius < 2 || radius > 20) add('warning', 'RADIUS_RANGE', mode, ['radius'])
  }
  if (spec.light.radius !== spec.dark.radius)
    add('warning', 'RADIUS_DRIFT', 'both', ['light.radius', 'dark.radius'])
  const status = issues.some((i) => i.severity === 'error') ? 'fail' : issues.length ? 'review' : 'pass'
  return { id: spec.id, scope: 'palette-only', status, checks, issues }
}
