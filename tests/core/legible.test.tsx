import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Tag, ThemeProvider, themeNames, themePacks, themes, type Palette } from '@loie-ui/react'
import { palette } from '../../packages/characters/src/colors'
import { legible, tones } from '../../packages/ui/src/legible'

afterEach(cleanup)

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (a: string, b: string, share: number) =>
  '#' +
  rgb(a)
    .map((v, i) => Math.round(v * share + rgb(b)[i] * (1 - share)))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
function contrast(a: string, b: string) {
  const [x, y] = [a, b].map((hex) => {
    const [r, g, blue] = rgb(hex).map((v) =>
      v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
    )
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue
  })
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
const design = (name: (typeof themeNames)[number]) => themePacks[name] ?? themes[name]

// Passes every check a pack goes through today, yet its links were 1.4:1.
const butter = {
  bg: '#fffdf5',
  surface: '#ffffff',
  text: '#2b2413',
  muted: '#6b5f45',
  line: '#ffffff',
  soft: '#fff3cf',
  primary: '#ffd45e',
  'on-primary': '#2b1a00',
  success: '#2f6b1e',
  danger: '#a3202f',
  focus: '#0b5cad',
  accent: '#e0a93a',
  gold: '#ffffff',
} satisfies Partial<Palette>

describe('legible palette colours', () => {
  // Only uses that measure below the line may differ from the original design.
  // Everything a theme does not list here keeps the exact colour it had.
  it.each<[string, string, string]>([
    ['light', 'clover lyre amber glowpost', '--au-cue --au-rim'],
    ['light', 'cloudbell', '--au-mark --au-cue --au-rim'],
    ['light', 'sakura verdant thunder tide neutral', '--au-rim'],
    ['dark', 'clover', '--au-info --au-rim-on'],
    ['dark', 'lyre cloudbell sakura', '--au-chosen --au-info --au-rim-on'],
    ['dark', 'amber verdant thunder tide glowpost neutral', '--au-knob-rim'],
  ])('changes only the weak uses of the %s themes %s', (mode, names, uses) => {
    const known = mode === 'light' ? 'light' : 'dark'
    for (const name of themeNames.filter((id) => names.split(' ').includes(id))) {
      const original = structuredClone(design(name)[known])
      expect(Object.keys(legible(design(name)[known], known)).join(' '), name).toBe(uses)
      expect(design(name)[known]).toEqual(original)
    }
  })
  it('covers every built-in theme in both modes', () => {
    expect([...themeNames].sort()).toEqual(
      'amber cloudbell clover glowpost lyre neutral sakura thunder tide verdant'.split(' '),
    )
  })

  it('darkens a pale brand for text and icons, and restores a vanishing edge', () => {
    const fixed = legible(butter, 'light')
    for (const fill of [butter.surface, butter.bg, butter.soft])
      expect(contrast(fixed['--au-ink'], fill)).toBeGreaterThanOrEqual(4.5)
    for (const name of ['--au-mark', '--au-field', '--au-rim', '--au-rim-on'])
      for (const fill of [butter.surface, butter.bg])
        expect(contrast(fixed[name], fill), name).toBeGreaterThanOrEqual(3)
    expect(contrast(fixed['--au-knob-rim'], butter.primary)).toBeGreaterThanOrEqual(4.5)
    // Still recognisably the pack's own yellow, not plain body text.
    const [r, , b] = rgb(fixed['--au-ink'])
    expect(r - b).toBeGreaterThan(60)
  })
  it('measures the blend and the background that are really painted', () => {
    // 62% of this primary on the page passes. 54% on the soft fill did not.
    const grey = {
      ...butter,
      ...{ text: '#080808', soft: '#afafaf', muted: '#111111', primary: '#999999' },
      ...{ success: '#123702', danger: '#610201', focus: '#000000' },
    }
    expect(palette(grey, 'light')).toBeTruthy()
    const current = mix(grey.primary, grey.text, 0.54)
    expect(contrast(current, grey.soft)).toBeLessThan(3.4)
    const fixed = legible(grey, 'light')
    expect(contrast(fixed['--au-chosen'], grey.soft)).toBeGreaterThanOrEqual(4.5)
    const note = fixed['--au-note'] ?? grey.accent
    expect(contrast(mix(note, grey.text, 0.44), grey.soft)).toBeGreaterThanOrEqual(4.5)
  })
  it('does not leave a control edge between two and three to one', () => {
    const line = '#aaaaaa'
    expect(contrast(line, butter.bg)).toBeGreaterThan(2)
    const fixed = legible({ ...butter, line }, 'light')
    for (const fill of [butter.surface, butter.bg])
      expect(contrast(fixed['--au-rim'], fill)).toBeGreaterThanOrEqual(3)
    // The field edge already blends in body text and was fine.
    expect(fixed['--au-field']).toBeUndefined()
  })
  it('lifts a sunken brand in dark mode', () => {
    const night = { ...butter, bg: '#101018', surface: '#1a1a26', soft: '#26263a', text: '#f4f2ff' }
    const fixed = legible({ ...night, accent: '#1a1a26', gold: '#1a1a26' }, 'dark')
    for (const fill of [night.surface, night.bg, night.soft])
      expect(contrast(fixed['--au-ink'], fill)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(fixed['--au-mark'], night.surface)).toBeGreaterThanOrEqual(3)
  })

  it('reaches each scope without leaking, and takes everything back on a switch', () => {
    const tree = (tokens?: Partial<Palette>) => (
      <ThemeProvider data-testid="outer" theme="tide" tokens={tokens}>
        <Tag color="primary">New</Tag>
        <ThemeProvider data-testid="inner" theme="tide" tokens={{ ...themes.tide.light }} />
      </ThemeProvider>
    )
    const view = render(tree(butter))
    const own = (id: string, name: string) => view.getByTestId(id).style.getPropertyValue(name)
    expect(own('outer', '--au-primary')).toBe(butter.primary)
    expect(contrast(own('outer', '--au-ink'), butter.surface)).toBeGreaterThanOrEqual(4.5)
    expect(own('inner', '--au-ink')).toBe('')
    expect(view.getByText('New').style.getPropertyValue('--au-tag')).toBe('var(--au-ink)')
    view.rerender(tree())
    for (const name of ['--au-ink', '--au-chosen', '--au-field', '--au-knob-rim'])
      expect(own('outer', name), name).toBe('')
    view.rerender(tree(butter))
    expect(own('outer', '--au-ink')).not.toBe('')
  })
  it('stays out of the way when a colour cannot be measured', () => {
    const readable = { ...butter, line: '#8c8c8c', accent: '#8a5a00' }
    expect(legible({ ...readable, primary: 'rebeccapurple', gold: 'var(--brand)' }, 'light')).toEqual({})
    expect(legible({ ...butter, surface: 'white' }, 'light')).toEqual({})
  })
  it('knows the same formulas as the stylesheets', () => {
    const file = (name: string) => readFileSync('packages/ui/src/' + name, 'utf8')
    const semantic = [...file('controls.css').matchAll(/--semantic: (#[\da-f]{6})/g)].map((m) => m[1])
    expect([...new Set(semantic)].sort()).toEqual([...tones].sort())
    const base = file('base.css')
    for (const formula of [
      '--au-chosen: color-mix(in srgb, var(--au-primary) 54%, var(--au-text))',
      '--au-tint: var(--au-soft)',
      '--au-field: color-mix(in srgb, var(--au-line) 73%, var(--au-text))',
      'var(--au-wash, 7%)',
    ])
      expect(base).toContain(formula)
    expect(file('navigation.css')).toContain('color-mix(in srgb, var(--au-key), var(--au-text) 46%)')
    expect(file('table/style.css')).toContain('color-mix(in srgb, var(--au-tint) 67%, var(--au-surface))')
    expect(file('choices.css')).toContain('color-mix(in srgb, var(--au-tint) 70%, var(--au-surface))')
    expect(file('choices.css')).toContain('color-mix(in srgb, var(--au-note), var(--au-text) 56%)')
    expect(file('workflow.css')).toContain('color-mix(in srgb, var(--au-note) 38%, var(--au-text))')
    expect(file('special/style.css')).toMatch(/var\(--au-key\) var\(--ax-amount, 62%\)/)
    expect(file('special/style.css')).toMatch(/data-mode='dark'\] \{\s*--ax-amount: 18%/)
    for (const share of ['var(--au-tone, 85%)', 'var(--au-tone, 34%)', 'var(--au-wash, 13%)'])
      expect(file('controls.css')).toContain(share)
  })
})

it.each(['light', 'dark'] as const)(
  'protects text on opposite %s fills without changing a nested theme',
  (mode) => {
    const surface = mode === 'light' ? '#ffffff' : '#000000'
    const soft = mode === 'light' ? '#000000' : '#ffffff'
    const tones = palette(
      {
        ...butter,
        surface,
        soft,
        bg: surface,
        primary: '#354c66',
        'on-primary': '#ffffff',
        text: '#757575',
        muted: '#757575',
        success: '#757575',
        danger: '#757575',
        focus: '#757575',
      },
      mode,
    )
    const fixed = legible(tones, mode)
    for (const share of [0.67, 0.7]) {
      expect(contrast(tones.text, mix(soft, surface, share))).toBeLessThan(4.5)
      expect(contrast(tones.text, mix(fixed['--au-tint'], surface, share))).toBeGreaterThanOrEqual(4.5)
    }
    const tree = (override?: Partial<Palette>) => (
      <ThemeProvider mode={mode} data-testid="outer" tokens={override}>
        <ThemeProvider theme="tide" data-testid="inner" tokens={design('tide')[mode]} />
      </ThemeProvider>
    )
    const view = render(tree(tones))
    expect(view.getByTestId('outer').style.getPropertyValue('--au-soft')).toBe(soft)
    expect(view.getByTestId('outer').style.getPropertyValue('--au-tint')).toBe(surface)
    expect(view.getByTestId('outer').style.getPropertyValue('--au-color-duration')).toBe('0s')
    expect(view.getByTestId('inner').style.getPropertyValue('--au-tint')).toBe('')
    expect(view.getByTestId('inner').style.getPropertyValue('--au-color-duration')).toBe('')
    view.rerender(tree())
    expect(view.getByTestId('outer').style.getPropertyValue('--au-tint')).toBe('')
    expect(view.getByTestId('outer').style.getPropertyValue('--au-color-duration')).toBe('')
  },
)

it('checks final washes and secondary text without rounding a failing ratio up to 4.5', () => {
  const dark = palette(
    {
      bg: '#4a3e22',
      surface: '#38630d',
      soft: '#532f00',
      primary: '#aac694',
      accent: '#ec52cd',
      line: '#b88102',
      gold: '#ab8a0c',
      'on-primary': '#000000',
      text: '#f7c7e4',
      muted: '#c7e4d4',
      success: '#eed3e0',
      danger: '#dfd0e9',
      focus: '#ccffff',
    },
    'dark',
  )
  const tag = legible(dark, 'dark')
  const ink = tag['--au-ink']
  const wash = parseFloat(tag['--au-wash'] ?? '7') / 100
  expect(contrast(ink, mix(ink, dark.surface, wash))).toBeGreaterThanOrEqual(4.5)
  const light = palette(
    {
      bg: '#ffd5ff',
      surface: '#ca9382',
      soft: '#7ea785',
      primary: '#66a94e',
      accent: '#437c93',
      line: '#9b121e',
      gold: '#4dfc59',
      'on-primary': '#000000',
      text: '#2d0d00',
      muted: '#353153',
      success: '#220017',
      danger: '#2e2837',
      focus: '#5c1b1a',
    },
    'light',
  )
  const card = legible(light, 'light')
  expect(
    contrast(light.muted, mix(card['--au-tint'] ?? light.soft, light.surface, 0.7)),
  ).toBeGreaterThanOrEqual(4.5)
})
