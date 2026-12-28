// @vitest-environment jsdom
import React, { StrictMode } from 'react'
import { cleanup, fireEvent, render, screen, act } from '@testing-library/react'
import { afterEach, it, expect, vi } from 'vitest'
import * as Data from '../../packages/ui/src/data'
import { dataExamples } from '../../packages/ui/src/data-demos'
import { ThemeProvider } from '../../packages/ui/src/provider'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('includes one example for each data control', () => {
  expect(Object.keys(Data).sort()).toEqual(Object.keys(dataExamples).sort())
  expect(Object.keys(dataExamples)).toHaveLength(15)
})

it('moves focus and selects calendar days across leap-month boundaries', () => {
  const change = vi.fn()
  render(
    <ThemeProvider locale="en-US">
      <Data.Calendar defaultValue="2024-01-31" onChange={change} />
    </ThemeProvider>,
  )
  fireEvent.keyDown(screen.getByRole('button', { name: /January 31/ }), { key: 'PageDown' })
  expect(document.activeElement?.getAttribute('data-day')).toBe('2024-02-29')
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
  expect(document.activeElement?.getAttribute('data-day')).toBe('2024-03-01')
  fireEvent.click(document.activeElement!)
  expect(change).toHaveBeenCalledWith('2024-03-01')
})
it('blocks unavailable dates while keeping keyboard navigation available', () => {
  const change = vi.fn()
  render(
    <ThemeProvider locale="en-US">
      <Data.Calendar
        defaultValue="2024-02-01"
        disabledDate={(day) => day.endsWith('02')}
        onChange={change}
      />
    </ThemeProvider>,
  )
  const day = screen.getByRole('button', { name: /February 2,/ })
  fireEvent.click(day)
  expect(change).not.toHaveBeenCalled()
  fireEvent.keyDown(day, { key: 'ArrowRight' })
  expect(document.activeElement?.getAttribute('data-day')).toBe('2024-02-03')
})
it('uses a roving tab stop and supports tree navigation', () => {
  const change = vi.fn()
  render(
    <Data.Tree
      items={[{ id: 'a', label: 'root', children: [{ id: 'b', label: 'leaf' }] }]}
      onChange={change}
    />,
  )
  const root = screen.getByRole('treeitem')
  fireEvent.keyDown(root, { key: 'ArrowRight' })
  expect(root.getAttribute('aria-expanded')).toBe('true')
  fireEvent.keyDown(root, { key: 'ArrowDown' })
  expect(document.activeElement?.getAttribute('aria-label')).toBe('leaf')
  fireEvent.keyDown(document.activeElement!, { key: 'Enter' })
  expect(change).toHaveBeenCalledWith('b')
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' })
  expect(document.activeElement).toBe(root)
  fireEvent.keyDown(root, { key: 'ArrowLeft' })
  expect(root.getAttribute('aria-expanded')).toBe('false')
})
it('clears countdown timers after changing targets, finishing and unmounting', () => {
  vi.useFakeTimers()
  const finish = vi.fn()
  const start = Date.now()
  const make = (target: number) => (
    <StrictMode>
      <Data.Countdown target={target} onFinish={finish} />
    </StrictMode>
  )
  const { rerender, unmount } = render(make(start + 3000))
  expect(screen.getByRole('timer').textContent).toEqual('00:00:03')
  expect(vi.getTimerCount()).toBe(1)
  rerender(make(start + 1250))
  expect(vi.getTimerCount()).toBe(1)
  act(() => {
    vi.advanceTimersByTime(1251)
  })
  expect(finish).toHaveBeenCalledTimes(1)
  expect(vi.getTimerCount()).toBe(0)
  rerender(make(start + 9000))
  expect(vi.getTimerCount()).toBe(1)
  unmount()
  expect(vi.getTimerCount()).toBe(0)
})
it('moves manually through wrapped slides and keeps accordion panels exclusive', () => {
  render(
    <ThemeProvider locale="en-US">
      <Data.Carousel items={['day', 'night']} />
      <Data.Collapse
        accordion
        defaultActiveKeys={['a']}
        items={[
          { id: 'a', label: 'A', children: 'first' },
          { id: 'b', label: 'B', children: 'second' },
        ]}
      />
    </ThemeProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }))
  expect(screen.getByText('night')).toBeTruthy()
  fireEvent.click(screen.getByText('B'))
  expect(screen.getByText('first').hidden).toBe(true)
  expect(screen.getByText('second').hidden).toBe(false)
})
it('allows selecting numeric heatmap cells and ignores missing readings', () => {
  const select = vi.fn()
  render(
    <Data.Heatmap
      title="Readings"
      columns={['A', 'B', 'C']}
      rows={[{ label: 'Lake', values: [0, null, -2] }]}
      onSelect={select}
    />,
  )
  expect(screen.getAllByRole('button')).toHaveLength(2)
  fireEvent.click(screen.getByText('-2'))
  expect(select).toHaveBeenCalledWith(0, 2, -2)
})
it('shows formatted figures and fallback initials', () => {
  render(
    <ThemeProvider locale="en-US">
      <Data.Statistic title="Cost" value={1500} formatOptions={{ style: 'currency', currency: 'USD' }} />
      <Data.Avatar name="Robin Lake" src="./a.png" />
    </ThemeProvider>,
  )
  expect(screen.getByText('$1,500.00')).toBeTruthy()
  fireEvent.error(screen.getByAltText(''))
  expect(screen.getByText('RL')).toBeTruthy()
})
