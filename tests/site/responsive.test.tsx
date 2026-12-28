import { it, expect, vi } from 'vitest'
import { render, act } from '@testing-library/react'
import { Grid, breakpoints, useMediaQuery } from '@loie-ui/react'
import { renderToString } from 'react-dom/server'
import { readFileSync } from 'node:fs'

it('sends every breakpoint with the first paint and leaves the choice to CSS', () => {
  const ui = <Grid data-testid="g" className="cards" columns={{ xs: 1, sm: 2, xl: 4 }} gap={8} />
  const html = renderToString(ui)
  const view = render(ui)
  const node = view.getByTestId('g')
  const tracks = Object.fromEntries(
    ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'].map((bp) => [
      bp,
      node.style.getPropertyValue('--au-cols-' + bp).match(/^repeat\((\d+)/)?.[1],
    ]),
  )
  expect(tracks).toEqual({ xs: '1', sm: '2', md: '2', lg: '2', xl: '4', xxl: '4' })
  // Nothing is measured in the browser, so hydration has nothing to correct.
  expect(node.style.gridTemplateColumns).toBe('')
  expect(node.className).toBe('au-grid cards')
  expect(html).toContain('--au-cols-xl:repeat(4')
  const original = window.innerWidth
  try {
    act(() => {
      window.innerWidth = 1300
      window.dispatchEvent(new Event('resize'))
    })
    expect(renderToString(ui)).toBe(html)
  } finally {
    window.innerWidth = original
  }
})
it('switches columns in CSS at the same widths the hooks use', () => {
  const css = readFileSync('packages/ui/src/base.css', 'utf8')
  const rules = [
    ...css.matchAll(/@media \(min-width: (\d+)px\) \{\s*\.au-grid \{\s*[^}]*--au-cols-(\w+)\)/g),
  ].map(([, width, bp]) => [bp, Number(width)])
  expect({ xs: 0, ...Object.fromEntries(rules) }).toEqual(breakpoints)
})
it('keeps fixed and custom tracks, and starts from one column when xs is missing', () => {
  const view = render(
    <>
      <Grid data-testid="fixed" columns={3} />
      <Grid data-testid="custom" columns="12rem 1fr" />
      <Grid data-testid="late" columns={{ lg: '2fr 1fr' }} style={{ rowGap: 4 }} />
    </>,
  )
  expect(view.getByTestId('fixed').style.gridTemplateColumns).toContain('repeat(3')
  expect(view.getByTestId('custom').style.gridTemplateColumns).toBe('12rem 1fr')
  const late = view.getByTestId('late').style
  expect(late.getPropertyValue('--au-cols-md')).toContain('repeat(1')
  expect(late.getPropertyValue('--au-cols-xxl')).toBe('2fr 1fr')
  expect(late.rowGap).toBe('4px')
})
it('releases media query listeners after update and unmount', () => {
  const removeEventListener = vi.fn()
  function View({ query }: { query: string }) {
    return <span>{String(useMediaQuery(query))}</span>
  }
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === 'screen',
    addEventListener: vi.fn(),
    removeEventListener,
  }))
  try {
    const view = render(<View query="print" />)
    expect(view.container.textContent).toBe('false')
    view.rerender(<View query="screen" />)
    expect(view.container.textContent).toBe('true')
    view.unmount()
    expect(removeEventListener.mock.calls).toHaveLength(2)
  } finally {
    vi.unstubAllGlobals()
  }
})
