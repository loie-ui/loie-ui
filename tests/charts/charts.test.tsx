import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider, themes, themeNames } from '@loie-ui/react'
import {
  AreaChart,
  LineChart,
  BarChart,
  PieChart,
  DonutChart,
  GaugeChart,
  RadarChart,
  ScatterChart,
  chartPresets,
  type ChartPreset,
} from '../../packages/charts/src/index'
import { appearance } from '../../packages/charts/src/appearance'
import legacy from '../portable/fixtures/consumer-0.3'

afterEach(cleanup)

const categories = ['Sun', 'Mon', 'Tue', 'Wed']
const series = [
  { name: 'Input', data: [12, null, 24, 0] },
  { name: 'Output', data: [1, 3, 6, 10] },
] as const
const parts = [
  { name: 'A', value: 21 },
  { name: 'B', value: 9 },
]
const indicators = ['A', 'B', 'C'].map((name) => ({ name, max: 10 }))

describe('Reading and selecting data', () => {
  it('starts on the selected series, distinguishing identical data indices', () => {
    const onSelect = vi.fn()
    const points = [
      {
        name: 'In',
        data: [
          [1, 5],
          [2, 1],
          [3, 2],
        ],
      },
      {
        name: 'Out',
        data: [
          [1, 3],
          [2, 4],
          [3, 5],
        ],
      },
    ] as const
    const sample = (selectedSeriesIndex?: number) => (
      <ScatterChart
        aria-label="Capacity"
        series={points}
        onSelect={onSelect}
        selectedIndex={1}
        selectedSeriesIndex={selectedSeriesIndex}
      />
    )
    const view = render(sample(1))
    const chart = view.getByRole('listbox')
    const option = () => view.getByRole('option')
    act(() => chart.focus())
    expect(option().textContent).toContain('Out')
    expect(option().getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(chart, { key: 'ArrowUp' })
    expect(option().textContent).toContain('In')
    expect(option().getAttribute('aria-selected')).toBe('false')
    expect(onSelect).not.toHaveBeenCalled()
    fireEvent.keyDown(chart, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledWith({
      name: 'In',
      seriesName: 'In',
      seriesIndex: 0,
      index: 1,
      value: [2, 1],
    })
    view.rerender(sample())
    expect(option().getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(chart, { key: 'ArrowDown' })
    expect(option().getAttribute('aria-selected')).toBe('true')
  })

  it.each([LineChart, AreaChart, BarChart])(
    'keeps the comparison date and the shared index in %s',
    (Chart) => {
      const onSelect = vi.fn()
      const view = render(
        <Chart
          aria-label="Requests"
          categories={['12/13', '12/14']}
          series={[
            { name: 'Current', data: [1710, 1230] },
            { name: 'Previous', data: [1268, 1437], pointNames: ['11/29'] },
          ]}
          onSelect={onSelect}
        />,
      )
      const chart = view.getByRole('listbox')
      fireEvent.keyDown(chart, { key: 'ArrowDown' })
      expect(view.getByRole('option').textContent).toContain('11/29')
      fireEvent.keyDown(chart, { key: 'Enter' })
      expect(onSelect).toHaveBeenCalledTimes(1)
      expect(onSelect).toHaveBeenCalledWith({
        seriesIndex: 1,
        index: 0,
        name: '11/29',
        value: 1268,
        seriesName: 'Previous',
      })
      fireEvent.keyDown(chart, { key: 'ArrowRight' })
      expect(view.getByRole('option').textContent).toContain('12/14')
    },
  )

  it('keeps original category indices, skips gaps, and waits for controlled selection', () => {
    const onSelect = vi.fn()
    const sample = (selectedIndex?: number) => (
      <StrictMode>
        <AreaChart
          aria-label="Requests"
          categories={categories}
          series={series}
          selectedIndex={selectedIndex}
          onSelect={onSelect}
        />
      </StrictMode>
    )
    const view = render(sample(-1))
    const chart = view.getByRole('listbox', { name: 'Requests' })
    const option = () => view.getByRole('option')
    const key = (key: string, repeat = false) => fireEvent.keyDown(chart, { key, repeat })
    act(() => chart.focus())
    expect(option().getAttribute('aria-setsize')).toBe('7')
    expect(option().getAttribute('aria-selected')).toBe('false')
    key('ArrowRight')
    expect(option().textContent).toContain('Tue')
    expect(chart.getAttribute('aria-activedescendant')).toBe(option().id)
    key('ArrowDown')
    expect(option().textContent).toContain('Output')
    expect(onSelect).not.toHaveBeenCalled()
    key('Enter')
    key('Enter', true)
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith({
      name: 'Tue',
      value: 6,
      index: 2,
      seriesName: 'Output',
      seriesIndex: 1,
    })
    expect(option().getAttribute('aria-selected')).toBe('false')
    view.rerender(sample(2))
    expect(option().getAttribute('aria-selected')).toBe('true')
    key('Home')
    expect(option().textContent).toContain('Sun')
    key('End')
    key('ArrowUp')
    key(' ')
    expect(onSelect).toHaveBeenLastCalledWith({
      name: 'Wed',
      value: 0,
      index: 3,
      seriesName: 'Input',
      seriesIndex: 0,
    })
    expect(key('Escape')).toBe(false)
    expect(key('Escape')).toBe(true)
    expect(option().textContent).toContain('Tue')
    view.rerender(sample())
    expect(option().getAttribute('aria-selected')).toBe('false')
    expect(onSelect).toHaveBeenCalledTimes(2)
  })

  it('keeps focus and the host draft during nested legacy theme and locale changes', () => {
    const frozen = JSON.stringify(legacy)
    const select = vi.fn()
    function sample(preset: ChartPreset, dark: boolean) {
      return (
        <ThemeProvider theme="clover">
          <ThemeProvider
            pack={legacy}
            mode={dark ? 'dark' : 'light'}
            locale={dark ? 'en-US' : 'zh-CN'}
            size={dark ? 'large' : 'small'}
          >
            <input aria-label="Draft" defaultValue="unsaved" />
            <BarChart
              aria-label="Totals"
              series={series}
              categories={categories}
              preset={preset}
              onSelect={select}
            />
          </ThemeProvider>
        </ThemeProvider>
      )
    }
    const view = render(sample('theme', false))
    const chart = view.getByRole('listbox')
    const draft = view.getByRole('textbox') as HTMLInputElement
    fireEvent.change(draft, { target: { value: 'edited' } })
    draft.setSelectionRange(2, 5)
    act(() => chart.focus())
    fireEvent.keyDown(chart, { key: 'ArrowRight' })
    for (const preset of chartPresets)
      for (const dark of [false, true]) {
        view.rerender(sample(preset, dark))
        expect(document.activeElement).toBe(chart)
        expect(view.getByRole('option').textContent).toContain('Tue')
        expect(chart.dataset.preset).toBe(preset)
        expect(chart.dataset.size).toBe(dark ? 'large' : 'small')
        expect(chart.textContent).toContain(dark ? 'Use the arrow keys' : '方向键')
        expect([draft.value, draft.selectionStart, draft.selectionEnd]).toEqual(['edited', 2, 5])
      }
    expect(select).not.toHaveBeenCalled()
    expect(JSON.stringify(legacy)).toBe(frozen)
  })

  it('returns complete coordinates and radar indicators without collapsing them to a scalar', () => {
    const select = vi.fn()
    const view = render(
      <ScatterChart
        aria-label="Latency"
        series={[
          {
            name: 'API',
            data: [
              [NaN, 1],
              [42, 1.5],
            ],
          },
        ]}
        onSelect={select}
        formatValue={(n) => n.toFixed(2)}
      />,
    )
    expect(view.getByRole('option').textContent).toContain('(42.00, 1.50)')
    fireEvent.keyDown(view.getByRole('listbox'), { key: 'Enter' })
    expect(select).toHaveBeenCalledWith({
      name: 'API',
      index: 1,
      seriesIndex: 0,
      seriesName: 'API',
      value: [42, 1.5],
    })
    view.rerender(
      <RadarChart
        aria-label="Scores"
        indicators={indicators}
        series={[
          { name: 'A1', data: [2, 4, 8] },
          { name: 'B1', data: [3, 5, 7] },
        ]}
        onSelect={select}
      />,
    )
    fireEvent.keyDown(view.getByRole('listbox'), { key: 'End' })
    expect(view.getByRole('option').textContent).toBe('B1\nA  3\nB  5\nC  7')
    fireEvent.keyDown(view.getByRole('listbox'), { key: ' ' })
    expect(select).toHaveBeenLastCalledWith({
      name: 'B1',
      index: 1,
      seriesIndex: 0,
      seriesName: 'B1',
      value: [3, 5, 7],
    })
  })

  it('keeps zero gauge data valid and exposes disabled, busy, error and recovery states', () => {
    const onSelect = vi.fn()
    const base = { 'aria-label': 'Capacity', value: 0, unit: '%', onSelect }
    const view = render(<GaugeChart {...base} disabled />)
    const chart = view.getByRole('listbox')
    expect(chart.tabIndex).toBe(-1)
    expect(view.getByRole('option').textContent).toContain('0%')
    fireEvent.keyDown(chart, { key: 'Enter' })
    expect(onSelect).not.toHaveBeenCalled()
    view.rerender(<GaugeChart {...base} loading error="Failed" />)
    expect(view.getByRole('status').textContent).toBe('加载中…')
    expect(view.queryByRole('listbox')).toBeNull()
    view.rerender(<GaugeChart {...base} error="Failed" />)
    expect(view.getByRole('alert').textContent).toBe('Failed')
    view.rerender(<GaugeChart {...base} value={200} emptyText="Outside range" />)
    expect(view.getByRole('status').textContent).toBe('Outside range')
    view.rerender(<GaugeChart {...base} value={15} />)
    fireEvent.keyDown(view.getByRole('listbox'), { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect.mock.calls[0][0].value).toBe(15)
  })

  it('does not invent proportions, join invalid points, or plot incomplete radar polygons', () => {
    const view = render(
      <ThemeProvider locale="en-US">
        <LineChart
          aria-label="Trend"
          categories={categories}
          series={[{ name: 'a', data: [NaN, null, Infinity] }]}
        />
        <PieChart aria-label="Reasons" data={[{ name: 'a', value: -1 }, ...parts]} />
        <DonutChart aria-label="Ratio" data={[{ name: 'a', value: 0 }]} />
        <RadarChart aria-label="Scores" indicators={indicators} series={[{ name: 'A', data: [3, 7] }]} />
        <GaugeChart aria-label="Rate" value={null} />
        <GaugeChart aria-label="Range" value={0} min={0} max={0} />
      </ThemeProvider>,
    )
    expect(view.getAllByRole('status').map((el) => el.textContent)).toEqual(Array(6).fill('No data'))
    expect(view.queryAllByRole('listbox')).toHaveLength(0)
    expect(view.container.querySelector('canvas')).toBeNull()
  })
})

it('hydrates the named server output without touching a zero-sized canvas', () => {
  const payload = '<img src=x onerror="alert(1)">'
  const app = (
    <ThemeProvider locale="en-US" mode="system">
      <DonutChart aria-label="Share" data={[{ name: payload, value: 12345 }]} />
      <LineChart aria-label="Cost" categories={categories} series={series} />
    </ThemeProvider>
  )
  const node = document.createElement('div')
  node.innerHTML = renderToString(app)
  document.body.append(node)
  const original = node.querySelector('[role=listbox]')
  expect(original?.textContent).toContain('12,345')
  expect(node.querySelector('img,canvas')).toBeNull()
  const view = render(app, { container: node, hydrate: true })
  expect(view.getByRole('listbox', { name: 'Share' })).toBe(original)
  expect(node.querySelector('img,canvas')).toBeNull()
  expect(node.textContent).toContain(payload)
})

function luminance(hex: string) {
  const full = hex.length === 4 ? hex.replace(/[\da-f]/gi, '$&$&') : hex
  const values = [1, 3, 5]
    .map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722
}
it('normalizes literal RGB colors before contrast checks and rejects unresolved CSS', () => {
  const tokens = {
    ...themes.neutral.light,
    surface: 'rgb(255,255,255)',
    text: 'rgb(40 40 40)',
    muted: 'rgba(90, 90, 90, 1)',
    primary: 'rgb(39, 84, 170)',
  }
  const look = appearance('theme', tokens, false, 'medium')
  expect([look.paper, look.text, look.muted, look.color(0)]).toEqual([
    '#ffffff',
    '#282828',
    '#5a5a5a',
    '#2754aa',
  ])
  for (const value of [
    'rgba(10,20,30,0.1)',
    'rgb(400,200,20)',
    'var(--color)',
    'url(unknown)',
    'not-a-color',
  ]) {
    const fallback = appearance(
      'theme',
      { ...tokens, surface: value, text: value, muted: value, primary: value },
      false,
      'medium',
    )
    expect(fallback.paper).toBe('#ffffff')
    expect(fallback.text).toBe('#000000')
    expect(fallback.muted).toBe(fallback.text)
    expect(fallback.colors).not.toContain(value)
  }
})
it('checks chart colors against the actual paper for every registered theme, legacy palette and preset', () => {
  const geometry = new Set<string>()
  for (const design of [...themeNames.map((name) => themes[name]), legacy])
    for (const mode of ['light', 'dark'] as const) {
      for (const preset of chartPresets) {
        const look = appearance(preset, design[mode], mode === 'dark', 'medium')
        const paper = luminance(look.paper)
        const contrast = (color: string) => {
          const ink = luminance(color)
          return (Math.max(paper, ink) + 0.05) / (Math.min(paper, ink) + 0.05)
        }
        expect(contrast(look.text)).toBeGreaterThanOrEqual(4.5)
        expect(contrast(look.muted)).toBeGreaterThanOrEqual(4.5)
        expect(look.colors.length).toBeGreaterThanOrEqual(3)
        for (const hue of look.colors) expect(contrast(hue)).toBeGreaterThanOrEqual(3)
        geometry.add([look.symbol, look.rule, look.line, look.smooth].join('/'))
      }
    }
  expect(geometry.size).toBe(chartPresets.length)
})
