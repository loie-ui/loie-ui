import type { Palette } from '@loie-ui/themes'

type Rgb = readonly [number, number, number]
type Pair = readonly [front: Rgb, back: Rgb]

function parse(value: string | undefined): Rgb | undefined {
  if (!value || !/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)) return
  const full = value.length === 4 ? value.replace(/[\da-f]/gi, '$&$&') : value
  const at = (i: number) => parseInt(full.slice(i, i + 2), 16)
  return [at(1), at(3), at(5)]
}
const channel = (value: number) => {
  const c = value / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const luminance = ([r, g, b]: Rgb) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
function contrast(a: Rgb, b: Rgb) {
  const x = luminance(a),
    y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
/** What the browser paints for color-mix(in srgb, a share, b). */
const mix = (a: Rgb, b: Rgb, share: number): Rgb => [
  Math.round(a[0] * share + b[0] * (1 - share)),
  Math.round(a[1] * share + b[1] * (1 - share)),
  Math.round(a[2] * share + b[2] * (1 - share)),
]
const css = (color: Rgb) => '#' + color.map((c) => c.toString(16).padStart(2, '0')).join('')
const white: Rgb = [255, 255, 255]
// Shares of 'soft' used on UI surfaces. The two end points can both pass
// even when their blend is indistinguishable from the text (e.g. grey on grey).
const tintShares = [0.4, 0.42, 0.48, 0.54, 0.55, 0.6, 0.62, 0.66, 0.67, 0.7, 0.74]
/** Fixed colours of toned buttons. Keep them in step with controls.css. */
export const tones = ['#08633e', '#824400', '#a52135', '#154b96']

/**
 * A pack is free to pick a pale or loud brand colour. The checks a pack goes
 * through do not cover every place where the components then use it, such as
 * link text, a blend with body text, an icon or the edge of a control.
 *
 * Each rule below names one such use: the variable, its colour, the least
 * contrast, and what is really painted on what. The stylesheet holds the same
 * formulas as defaults. A use that already works is left out of the result and
 * keeps its exact colour. The pack itself is never changed.
 */
export function legible(tokens: Partial<Palette>, mode: 'light' | 'dark') {
  const result: Record<string, string> = {}
  const light = mode === 'light'
  const color = (key: keyof Palette) => parse(tokens[key])
  const text = color('text'),
    surface = color('surface'),
    bg = color('bg'),
    soft = color('soft')
  if (!text || !surface || !bg || !soft) return result
  const primary = color('primary'),
    accent = color('accent'),
    gold = color('gold'),
    line = color('line'),
    muted = color('muted') ?? text,
    good = color('success'),
    bad = color('danger'),
    focus = color('focus')
  const hue = (name: string, base?: Rgb) => parse(result[name]) ?? base

  // Keep the original soft colour for solid selections. When a tint loses
  // contrast, use the already verified surface for that family of backgrounds.
  const inks = [text, muted, good, bad]
  const unsafe = tintShares.some((share) => {
    const fill = mix(soft, surface, share)
    return inks.some((ink) => ink && contrast(ink, fill) < 4.5) || (focus && contrast(focus, fill) < 3)
  })
  const tint = unsafe ? surface : soft
  if (unsafe) {
    result['--au-tint'] = css(surface)
    // CSS transitions also mix the fills, even when both endpoints pass.
    // Keep movement and scale feedback, skip just the unsafe colour interpolation.
    result['--au-color-duration'] = '0s'
  }

  // Body text is checked against every surface when a pack is read, so leaning
  // towards it always ends well. The margin absorbs rounding in the browser.
  function rule(
    name: string,
    colour: Rgb | undefined,
    least: number,
    painted: (colour: Rgb) => Pair[],
    towards = text!,
  ) {
    if (!colour) return
    const works = (c: Rgb, margin = 1) =>
      painted(c).every(([front, back]) => contrast(front, back) >= least * margin)
    if (works(colour)) return
    let next = towards
    for (let share = 0.02; share < 1; share += 0.02) {
      const candidate = mix(towards, colour, share)
      if (!works(candidate, 1.01)) continue
      next = candidate
      break
    }
    result[name] = css(next)
  }
  const on =
    (...backs: Rgb[]) =>
    (front: Rgb): Pair[] =>
      backs.map((back) => [front, back])
  const blended =
    (shares: number[], ...backs: Rgb[]) =>
    (base: Rgb): Pair[] =>
      shares.flatMap((share) => on(...backs)(mix(base, text!, share)))

  // Links, text buttons and tags. A tag sits on a tint of its own colour.
  rule('--au-ink', light ? primary : accent && mix(accent, white, 0.55), 4.5, (c) =>
    on(surface, bg, soft, mix(c, surface, 0.07))(c),
  )
  // Brand blended with body text: selected tabs, headings and the special
  // components, which also sit on their own tint and on the soft fill.
  rule('--au-key', primary, 4.5, (c) => [
    ...blended([0.54, 0.62], surface, bg)(c),
    ...blended([light ? 0.62 : 0.18], surface, bg, mix(tint, surface, 0.48), soft)(c),
  ])
  // The same blend for the entry that is current, chosen or hovered.
  rule('--au-chosen', primary && mix(primary, text, 0.54), 4.5, on(soft))
  // Accent blended with body text: answers, running steps and their badges.
  rule('--au-note', accent, 4.5, blended([0.44, 0.38], surface, bg, soft))
  // Icons that carry a meaning.
  rule('--au-mark', gold, 3, on(surface, bg, soft))
  rule('--au-info', primary, 3, on(surface))
  rule('--au-cue', accent, 3, on(surface, soft, mix(tint, surface, 0.67)))
  // Edges without which a control could not be made out.
  rule('--au-field', line && mix(line, text, 0.73), 3, on(surface, bg))
  rule('--au-rim', line, 3, on(surface, bg))
  rule('--au-rim-on', primary, 3, on(surface, bg))
  if (primary && tokens['on-primary'] && contrast(white, primary) < 3)
    result['--au-knob-rim'] = tokens['on-primary']
  // Numbers on the strongest cell of a heatmap.
  rule('--au-heat', accent, 4.5, (c) => [[text, mix(c, surface, 0.42)]], surface)

  // Tags, notices, results and toned buttons sit on a wash of their own colour.
  // It moves the surface the pack was checked against, so weaken it if needed.
  const fixed = tones.map((tone) => parse(tone)!)
  const ink = hue('--au-ink', light ? primary : accent && mix(accent, white, 0.55))
  const washes: { tint?: Rgb; share: number; fronts: Rgb[] }[] = [
    ...[ink, muted, good, bad].map((tint) => ({ tint, share: 0.07, fronts: [tint ?? text] })),
    { tint: good, share: 0.09, fronts: [good ?? text, text, muted] },
    { tint: bad, share: 0.08, fronts: [bad ?? text, text, muted] },
    ...[hue('--au-info', primary), good, hue('--au-mark', gold), bad].map((tint) => ({
      tint,
      share: 0.06,
      fronts: [text, muted],
    })),
    ...(light ? fixed.map((tint) => ({ tint, share: 0.13, fronts: [text] })) : []),
  ]
  const washed = (weaker?: number) =>
    washes.every(
      ({ tint, share, fronts }) =>
        !tint || fronts.every((front) => contrast(front, mix(tint, surface, weaker ?? share)) >= 4.5),
    )
  const wash = washed() ? undefined : ([0.04, 0.02].find(washed) ?? 0)
  if (wash !== undefined) result['--au-wash'] = Math.round(wash * 100) + '%'

  // Toned buttons bring fixed colours. A mid-tone paper needs less of them.
  const toned = (share: number) =>
    fixed.every((tone) =>
      on(
        surface,
        bg,
        mix(tone, surface, wash ?? (light ? 0.13 : 0.27)),
      )(mix(tone, light ? text : white, share)).every(([front, back]) => contrast(front, back) >= 4.5),
    )
  const [usual, ...weaker] = light ? [0.85, 0.7, 0.55, 0.4, 0.25, 0.1] : [0.34, 0.25, 0.15, 0.05]
  if (!toned(usual)) result['--au-tone'] = Math.round((weaker.find(toned) ?? 0) * 100) + '%'
  return result
}
