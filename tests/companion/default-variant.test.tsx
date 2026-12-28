import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import {
  DeskCompanion,
  Input,
  ThemeProvider,
  defaultCompanionVariant,
  type CompanionPixelSkin,
  type CompanionSkin,
  type DeskCompanionProps,
} from '@loie-ui/react'

const atlas = { src: './motion/idle.png', rows: 1, columns: 2, frames: 2, fps: 10 }
const portrait = { width: 1, height: 1, pixels: new Uint8Array([22, 55, 77, 255]) }
const idle = {
  width: 32,
  height: 32,
  frames: 2,
  fps: 10,
  palette: new Uint8Array(1024),
  indices: new Uint8Array(2048),
}
const pixel: CompanionPixelSkin = {
  kind: 'pixels',
  id: 'same-author/paints@1',
  name: 'Paints',
  chibi: portrait,
  classic: portrait,
}
const png: CompanionSkin = { name: 'Harbor', chibi: './small.png', classic: './tall.png' }
const server = (options: DeskCompanionProps) => renderToString(<DeskCompanion {...options} />)
afterEach(cleanup)

it('starts in classic with either two or no tracks and honors explicit choices', () => {
  for (const props of [
    {},
    { skin: png },
    { skin: pixel },
    { skin: { ...png, motion: { chibi: { idle: atlas }, classic: { idle: atlas } } } },
    { skin: { ...pixel, motion: { chibi: { idle }, classic: { idle } } } },
    { actionSet: { classic: { idle: atlas }, chibi: { idle: atlas } } },
  ]) {
    expect(server(props)).toContain('data-variant="classic"')
    expect(server({ ...props, variant: 'chibi' })).toContain('data-variant="chibi"')
  }
})

it('keeps the only animated style of a legacy skin even before consent and never switches a forced portrait', () => {
  for (const props of [
    { skin: { ...png, motion: { chibi: { idle: atlas } } } },
    { skin: { ...pixel, motion: { chibi: { idle } } } },
    { actionSet: { chibi: { wave: atlas } } },
  ]) {
    for (const motion of [true, false]) {
      const html = server({ ...props, motion })
      expect(html).toContain('data-variant="chibi"')
      expect(html).not.toMatch(/au-companion-atlas|<img|rel="preload"/)
      expect(server({ ...props, variant: 'classic', motion })).toContain('data-variant="classic"')
    }
  }
})

it('does not let malformed or inherited metadata select an unavailable track', () => {
  const trap = vi.fn()
  const invalid = { ...idle, indices: new Uint8Array(3) }
  expect(defaultCompanionVariant({ ...pixel, motion: { chibi: { idle: invalid } } })).toBe('classic')
  expect(
    defaultCompanionVariant({ ...pixel, motion: { classic: { idle: invalid }, chibi: { idle } } }),
  ).toBe('chibi')
  expect(
    defaultCompanionVariant({
      ...png,
      motion: { chibi: { idle: { ...atlas, src: 'https://bad.example/a.png' } } },
    }),
  ).toBe('classic')
  expect(defaultCompanionVariant({ ...pixel, motion: Object.create({ chibi: { idle } }) })).toBe(
    'classic',
  )
  const guarded = Object.defineProperty({ ...pixel }, 'motion', { get: trap })
  expect(defaultCompanionVariant(guarded, Object.defineProperty({}, 'chibi', { get: trap }))).toBe(
    'classic',
  )
  expect(defaultCompanionVariant(Object.defineProperty({ ...png }, 'motion', { get: trap }))).toBe(
    'classic',
  )
  expect(defaultCompanionVariant(undefined, { chibi: { routine: atlas } })).toBe('classic')
  // A valid idle is decisive. Extra names must not be enumerated on a
  // gallery rerender or while the user types in the surrounding editor.
  const enumerated = vi.fn(() => ['idle'])
  const classic = new Proxy({ idle: atlas }, { ownKeys: enumerated })
  expect(defaultCompanionVariant(undefined, { classic, chibi: { idle: atlas } })).toBe('classic')
  expect(enumerated).not.toHaveBeenCalled()
  expect(trap).not.toHaveBeenCalled()
})

it('recomputes only the implicit variant on skin changes, retaining captured input and role identity', () => {
  const tree = (skin?: CompanionSkin, variant?: 'classic' | 'chibi') => (
    <ThemeProvider theme="clover">
      <Input aria-label="Draft" />
      <ThemeProvider theme="tide" mode="dark">
        <DeskCompanion skin={skin} variant={variant} motion={false} />
      </ThemeProvider>
    </ThemeProvider>
  )
  const view = render(tree())
  const input = view.getByRole('textbox') as HTMLInputElement
  fireEvent.change(input, { target: { value: 'untouched' } })
  input.focus()
  expect(view.getByRole('group').dataset.variant).toBe('classic')
  const legacy = { ...png, motion: { chibi: { idle: atlas } } }
  view.rerender(tree(legacy))
  expect(view.getByRole('group', { name: png.name }).dataset.variant).toBe('chibi')
  expect(view.container.querySelector('img')?.getAttribute('src')).toBe(png.chibi)
  view.rerender(tree(legacy, 'classic'))
  expect(view.container.querySelector('img')?.getAttribute('src')).toBe(png.classic)
  view.rerender(tree(png))
  expect(view.getByRole('group').dataset.variant).toBe('classic')
  expect(input.value).toBe('untouched')
  expect(document.activeElement).toBe(input)
})
