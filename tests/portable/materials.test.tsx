import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import {
  Button,
  Card,
  ElementSeal,
  Input,
  ThemeProvider,
  themes,
  themeNames,
  type ThemeName,
  type ThemePack,
} from '@loie-ui/react'
import { decodeCharacterPack, encodeCharacterPack, type ColorPalette } from '@loie-ui/characters'
import { toCharacterTheme } from '@loie-ui/characters/theme'
import { choices, samplePack } from '../../site/wardrobe/presets'

afterEach(cleanup)

it('starts a new app in neutral while preserving the host choice and live input in nested scopes', () => {
  const nested = (theme?: ThemeName) => (
    <ThemeProvider theme={theme}>
      <ThemeProvider>
        <Card title="Queue">
          <Input aria-label="Draft" />
        </Card>
      </ThemeProvider>
      <ThemeProvider theme="clover">
        <Card title="Journal">Content</Card>
      </ThemeProvider>
    </ThemeProvider>
  )
  const view = render(nested())
  const card = (title: string) => view.getByText(title).closest('.au-card')!
  const draft = view.getByLabelText<HTMLInputElement>('Draft')
  expect(draft.closest('.au-root')?.getAttribute('data-theme')).toBe('neutral')
  expect(card('Queue').querySelector('.au-charm, .au-corners')).toBeNull()
  expect(card('Journal').querySelector('.au-charm')).toBeTruthy()
  expect(renderToString(nested())).toContain('data-theme="neutral"')
  expect(themeNames.filter((t) => t === 'neutral')).toHaveLength(1)
  fireEvent.change(draft, { target: { value: 'still editing' } })
  draft.focus()
  draft.setSelectionRange(1, 6)
  for (const name of ['tide', 'glowpost', 'neutral'] as const) {
    view.rerender(nested(name))
    expect(view.getByLabelText('Draft')).toBe(draft)
    expect(document.activeElement).toBe(draft)
    expect([draft.value, draft.selectionStart, draft.selectionEnd]).toEqual(['still editing', 1, 6])
    expect(Boolean(card('Queue').querySelector('.au-corners'))).toBe(name !== 'neutral')
  }
})

const colours = (palette: typeof themes.tide.light): ColorPalette => {
  const result = {} as ColorPalette
  for (const key of Object.keys(palette) as (keyof typeof palette)[]) {
    if (key === 'radius') continue
    const s = palette[key]
    result[key] = s.length === 4 ? s.replace(/[a-f0-9]/gi, '$&$&') : s
  }
  return result
}
it.each([
  ['tide', 'wave'],
  ['glowpost', 'wing'],
] as const)(
  'shares %s geometry with a verified %s file without aliasing its identity',
  async (theme, motif) => {
    const content = decodeCharacterPack(await samplePack(choices[1]))
    const source = themes[theme]
    content.manifest.appearance = {
      light: colours(source.light),
      dark: colours(source.dark),
      motif,
      radiusPx: parseInt(source.light.radius),
    }
    const bytes = encodeCharacterPack(content)
    const model = toCharacterTheme(decodeCharacterPack(bytes))
    const example = (pack?: ThemePack) => (
      <ThemeProvider theme={theme} pack={pack}>
        <Card title="Header">
          <ElementSeal label="Mark" />
          <Button variant="primary">Click</Button>
        </Card>
      </ThemeProvider>
    )
    const view = render(example())
    const getPaths = () => Array.from(view.container.querySelectorAll('path'), (p) => p.getAttribute('d'))
    const paths = getPaths()
    view.rerender(example(model))
    const host = view.container.querySelector('.au-root')!
    expect(host.getAttribute('data-theme')).toBe(model.id)
    expect(host.getAttribute('data-au-material')).toBe(motif)
    expect(getPaths()).toEqual(paths)
    expect(encodeCharacterPack(decodeCharacterPack(bytes))).toEqual(bytes)
    const own = { ...model, light: { ...model.light, primary: '#385277' } }
    view.rerender(example(own))
    expect((host as HTMLElement).style.getPropertyValue('--au-primary')).toBe('#385277')
  },
)
