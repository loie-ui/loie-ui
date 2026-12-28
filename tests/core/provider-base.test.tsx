import * as React from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { ThemeProvider, useI18n, useTheme } from '../../packages/ui/src/provider'
import { Button, CopyButton, IconButton, Splitter, ToggleButton, Tag } from '../../packages/ui/src/base'
import { ElementSeal } from '../../packages/ui/src/seal'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function Probe({ name }: { name: string }) {
  const { t, number, date } = useI18n()
  const { resolvedMode, theme, locale } = useTheme()
  return (
    <output aria-label={name}>
      {[
        theme,
        resolvedMode,
        locale,
        t('保存', 'Save'),
        t('取消', 'Cancel'),
        t('原型', 'constructor'),
        number(1234.5, { minimumFractionDigits: 2 }),
        date(Date.UTC(2026, 4, 12), {
          timeZone: 'UTC',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }),
      ].join('|')}
    </output>
  )
}
it('inherits scoped tokens, supports non-English locale formatting and restores parent messages', () => {
  const view = render(
    <ThemeProvider
      locale="en-US"
      theme="lyre"
      mode="dark"
      tokens={{ line: '#123456' }}
      messages={{ Save: 'Store', Cancel: 'Dismiss' }}
    >
      <Probe name="Outer" />
      <ThemeProvider
        locale="de-DE"
        mode="light"
        theme="amber"
        messages={{ Save: 'Sichern' }}
        tokens={{ primary: '#102030' }}
      >
        <Probe name="Inner" />
      </ThemeProvider>
      <Probe name="After" />
    </ThemeProvider>,
  )
  const inner = view.getByLabelText('Inner')
  const deDate = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'UTC',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(Date.UTC(2026, 4, 12))
  expect(inner.textContent).toBe('amber|light|de-DE|Sichern|Cancel|constructor|1.234,50|' + deDate)
  expect(inner.parentElement?.lang).toBe('de-DE')
  expect(inner.parentElement?.style.getPropertyValue('--au-line')).toBe('#123456')
  expect(inner.parentElement?.style.getPropertyValue('--au-primary')).toBe('#102030')
  const outer = view.getByLabelText('Outer')
  expect(outer.textContent).toContain('lyre|dark|en-US|Store|Dismiss|constructor|1,234.50|')
  expect(view.getByLabelText('After').textContent).toBe(outer.textContent)
})
it('subscribes to system appearance once per live provider and releases subscriptions on mode change and unmount', () => {
  const listeners = new Set<() => void>()
  const mq = {
    matches: false,
    addEventListener: (name: string, fn: () => void) => {
      if (name === 'change') listeners.add(fn)
    },
    removeEventListener: (name: string, fn: () => void) => {
      if (name === 'change') listeners.delete(fn)
    },
  }
  const match = vi.fn(() => mq)
  vi.stubGlobal('matchMedia', match)
  const fixture = (mode: 'dark' | 'light' | 'system') => (
    <React.StrictMode>
      <ThemeProvider mode={mode}>
        <Probe name="Live" />
        <ToggleButton defaultPressed>Keep</ToggleButton>
      </ThemeProvider>
    </React.StrictMode>
  )
  const view = render(fixture('light'))
  expect(match).not.toHaveBeenCalled()
  view.rerender(fixture('system'))
  expect(listeners.size).toBe(1)
  const button = view.getByRole('button', { name: 'Keep' })
  fireEvent.click(button)
  act(() => {
    mq.matches = true
    listeners.forEach((update) => update())
  })
  expect(view.getByLabelText('Live').textContent).toContain('|dark|')
  expect(button.getAttribute('aria-pressed')).toBe('false')
  view.rerender(fixture('light'))
  expect(listeners.size).toBe(0)
  view.rerender(fixture('system'))
  expect(listeners.size).toBe(1)
  expect(match).toHaveBeenCalledTimes(1)
  view.unmount()
  expect(listeners.size).toBe(0)
})
it('keeps seal gradients scoped across theme changes and decorative seals out of accessible names', () => {
  const tree = (theme: 'amber' | 'lyre') => (
    <ThemeProvider theme={theme}>
      <ElementSeal aria-label="Primary" />
      <ElementSeal label="Other" theme="cloudbell" />
      <span id="caption">Frost</span>
      <ElementSeal aria-labelledby="caption" />
      <ElementSeal />
    </ThemeProvider>
  )
  const view = render(tree('amber'))
  const primary = view.getByRole('img', { name: 'Primary' })
  const second = view.getByRole('img', { name: 'Other' })
  const path = (node: HTMLElement) => node.querySelector('path')!.getAttribute('d')
  const a = path(primary),
    b = path(second)
  expect(view.getByRole('img', { name: 'Frost' })).toBeTruthy()
  expect(view.getAllByRole('img')).toHaveLength(3)
  view.rerender(tree('lyre'))
  expect(path(primary)).not.toBe(a)
  expect(path(second)).toBe(b)
  const gradients = Array.from(view.container.querySelectorAll('defs [id]'), (n) => n.id)
  expect(new Set(gradients).size).toBe(gradients.length)
  for (const svg of view.container.querySelectorAll('svg')) {
    const fill = svg.querySelector('circle')!.getAttribute('fill')!
    const id = fill.slice(5, -1)
    expect(svg.contains(document.getElementById(id))).toBe(true)
  }
  expect(() => renderToString(tree('amber'))).not.toThrow()
})
it('keeps a controlled toggle state, event cancellation, disabled controls and submit behavior independent', () => {
  const changed = vi.fn(),
    submit = vi.fn(),
    loaded = vi.fn(),
    removed = vi.fn()
  const view = render(
    <ThemeProvider locale="en-US">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <ToggleButton pressed onPressedChange={changed}>
          Visible
        </ToggleButton>
        <ToggleButton onClick={(e) => e.preventDefault()} onPressedChange={changed}>
          Blocked
        </ToggleButton>
        <Button type="submit" loading onClick={loaded}>
          Sync
        </Button>
        <IconButton name="edit" label="Edit" />
        <Tag onClose={removed}>Snow</Tag>
      </form>
    </ThemeProvider>,
  )
  const toggle = view.getByText('Visible')
  fireEvent.click(toggle)
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
  expect(changed).toHaveBeenCalledWith(false)
  fireEvent.click(view.getByText('Blocked'))
  expect(changed).toHaveBeenCalledTimes(1)
  const sync = view.getByText('Sync')
  expect(sync.getAttribute('aria-busy')).toBe('true')
  fireEvent.click(sync)
  expect(loaded).not.toHaveBeenCalled()
  fireEvent.click(view.getByRole('button', { name: 'Edit' }))
  fireEvent.click(view.getByRole('button', { name: 'Remove' }))
  expect(removed).toHaveBeenCalledTimes(1)
  expect(submit).not.toHaveBeenCalled()
})
it('mirrors arrow keys for RTL, bounds the splitter and respects a controlled owner', () => {
  const changed = vi.fn()
  const view = render(
    <ThemeProvider locale="ar" dir="rtl">
      <Splitter first="A" second="B" min={12} max={80} defaultValue={60} onChange={changed} />
    </ThemeProvider>,
  )
  const handle = view.getByRole('separator')
  for (const key of ['ArrowRight', 'ArrowLeft', 'End', 'Home', 'Tab']) fireEvent.keyDown(handle, { key })
  expect(changed.mock.calls).toEqual([[58], [60], [80], [12]])
  expect(handle.getAttribute('aria-valuenow')).toBe('12')
  view.rerender(
    <ThemeProvider locale="en-US" dir="ltr">
      <Splitter first="A" second="B" value={35} onChange={changed} />
    </ThemeProvider>,
  )
  fireEvent.keyDown(handle, { key: 'ArrowRight' })
  expect(changed).toHaveBeenLastCalledWith(37)
  expect(handle.getAttribute('aria-valuenow')).toBe('35')
})
it('cancels clipboard requests, exposes write errors and clears the feedback timer on unmount', async () => {
  vi.useFakeTimers()
  const denied = new Error('Permission denied')
  const writeText = vi.fn().mockRejectedValueOnce(denied).mockResolvedValueOnce(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const copy = vi.fn(),
    error = vi.fn()
  const fixture = (block: boolean) => (
    <ThemeProvider locale="en-US">
      <CopyButton
        text="Journal"
        onCopy={copy}
        onError={error}
        onClick={(e) => {
          if (block) e.preventDefault()
        }}
      />
    </ThemeProvider>
  )
  const view = render(fixture(true))
  const button = view.getByRole('button')
  fireEvent.click(button)
  expect(writeText).not.toHaveBeenCalled()
  view.rerender(fixture(false))
  await act(async () => {
    fireEvent.click(button)
  })
  expect(error).toHaveBeenCalledWith(denied)
  expect(button.textContent).toBe('Copy failed')
  act(() => vi.advanceTimersByTime(1800))
  expect(button.textContent).toBe('Copy')
  await act(async () => {
    fireEvent.click(button)
  })
  expect(writeText).toHaveBeenCalledWith('Journal')
  expect(button.textContent).toBe('Copied')
  expect(copy).toHaveBeenCalledTimes(1)
  view.unmount()
  expect(vi.getTimerCount()).toBe(0)
})

it('inherits overrides within a locale and drops them when the inner language changes', () => {
  const fixture = (locale: 'en-US' | 'zh-CN' | undefined) => (
    <ThemeProvider locale="zh-CN" messages={{ Save: '存档', Cancel: '返回' }}>
      <Probe name="Parent" />
      <ThemeProvider locale={locale} theme="sakura">
        <Probe name="Nested" />
      </ThemeProvider>
    </ThemeProvider>
  )
  const v = render(fixture(undefined))
  const nested = () => v.getByLabelText('Nested').textContent
  expect(nested()).toContain('|zh-CN|存档|返回|')
  v.rerender(fixture('en-US'))
  expect(nested()).toContain('|en-US|Save|Cancel|')
  expect(v.getByLabelText('Parent').textContent).toContain('|zh-CN|存档|返回|')
  v.rerender(fixture('zh-CN'))
  expect(nested()).toContain('|zh-CN|存档|返回|')
})
