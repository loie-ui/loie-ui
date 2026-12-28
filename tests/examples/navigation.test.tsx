import React from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '../../packages/ui/src/provider'
import {
  Anchor,
  BackTop,
  Breadcrumb,
  CommandPalette,
  Dropdown,
  Menu,
  Pagination,
  Segmented,
  Steps,
  Tabs,
} from '../../packages/ui/src/navigation'
import { navigationExamples } from '../../packages/ui/src/navigation-demos'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const items = [
  { value: 'library', label: 'Library' },
  { value: 'closed', label: 'Closed', disabled: true },
  { value: 'open', label: 'Open' },
]

describe('navigation', () => {
  it('keeps all ten examples in the catalog', () => {
    expect(Object.keys(navigationExamples)).toHaveLength(10)
  })
  it('skips disabled tabs, preserves edits and links each tab with its panel', () => {
    render(<Tabs items={items.map((x) => ({ ...x, children: <input aria-label={x.value} /> }))} />)
    const [a, , b] = screen.getAllByRole('tab')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'kept' } })
    fireEvent.keyDown(a, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(b)
    expect(screen.getByRole('tabpanel').id).toBe(b.getAttribute('aria-controls'))
    fireEvent.keyDown(b, { key: 'Home' })
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('kept')
  })
  it('supports controlled radio groups with RTL keyboard navigation', () => {
    const onChange = vi.fn()
    render(
      <ThemeProvider dir="rtl">
        <Segmented
          value="open"
          options={[...items, { value: 'next', label: 'Next' }]}
          onChange={onChange}
        />
      </ThemeProvider>,
    )
    const open = screen.getByRole('radio', { name: 'Open' })
    fireEvent.keyDown(open, { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenCalledWith('next')
    expect(open.getAttribute('aria-checked')).toBe('true')
  })
  it('does not follow unsafe breadcrumb protocols', () => {
    render(
      <Breadcrumb
        items={[
          { label: 'Home', href: './home' },
          { label: 'Bad', href: 'javascript:alert(1)' },
          { label: 'Here' },
        ]}
      />,
    )
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.getByText('Here').getAttribute('aria-current')).toBe('page')
  })
  it('supports menu and step keyboard activation', () => {
    const click = vi.fn()
    const { rerender } = render(<Menu items={items} onChange={click} />)
    fireEvent.keyDown(screen.getByText('Library'), { key: 'ArrowDown' })
    expect(click).toHaveBeenCalledWith('open')
    rerender(<Steps items={items} defaultValue="open" onChange={click} />)
    fireEvent.keyDown(screen.getByText('Open'), { key: 'ArrowLeft' })
    expect(click).toHaveBeenCalledWith('library')
  })
  it('marks nothing as the current page when the value is not in the menu', () => {
    const view = render(<Menu items={items} value="settings" />)
    expect(view.container.querySelector('[aria-current]')).toBeNull()
    // The first available entry still receives keyboard focus.
    expect(screen.getByRole('button', { name: 'Library' }).tabIndex).toBe(0)
    view.rerender(<Menu items={items} value="open" />)
    expect(screen.getByRole('button', { name: 'Open' }).getAttribute('aria-current')).toBe('page')
    // An entry that cannot be used right now may still be where the user is.
    view.rerender(<Menu items={items} value="closed" />)
    expect(screen.getByRole('button', { name: 'Closed' }).getAttribute('aria-current')).toBe('page')
  })
  it('shows no step and no option as chosen when the value names neither', () => {
    const change = vi.fn()
    const tree = (value?: string, list = items) => (
      <>
        <Steps items={list} value={value} onChange={change} />
        <Segmented options={list} value={value} onChange={change} />
      </>
    )
    const view = render(tree('lost'))
    const steps = () => within(screen.getByRole('navigation', { name: '步骤' }))
    const step = () => view.container.querySelector('[aria-current=step]')?.textContent
    const done = () => view.container.querySelectorAll('[data-completed]').length
    const picked = () =>
      screen.getAllByRole('radio').flatMap((node) => {
        return node.getAttribute('aria-checked') === 'true' ? [node.textContent] : []
      })
    expect([step(), done(), picked()]).toEqual([undefined, 0, []])
    expect(steps().getByRole('button', { name: /Library/ }).textContent).toBe('1Library')
    // The keyboard can still get in, at one entry that works.
    const entries = () => screen.getAllByRole('radio').filter((node) => node.tabIndex === 0)
    expect(entries().map((node) => node.textContent)).toEqual(['Library'])
    fireEvent.keyDown(entries()[0], { key: 'ArrowRight' })
    expect(change.mock.calls).toEqual([['open']])
    fireEvent.click(entries()[0])
    expect(change).toHaveBeenLastCalledWith('library')
    // A value that names an unavailable entry is shown as it is.
    view.rerender(tree('closed'))
    expect([step(), done(), picked()]).toEqual(['2Closed', 1, ['Closed']])
    expect(entries().map((node) => node.textContent)).toEqual(['Library'])
    // Removing the chosen entry does not move the choice, and nothing is reported.
    change.mockClear()
    view.rerender(tree('open'))
    expect([step(), picked()]).toEqual(['3Open', ['Open']])
    view.rerender(tree('open', items.slice(0, 2)))
    expect([step(), done(), picked()]).toEqual([undefined, 0, []])
    expect(change).not.toHaveBeenCalled()
  })
  it('starts at the first available entry when nobody chose a value', () => {
    const list = [{ value: 'closed', label: 'Closed', disabled: true }, items[0], items[2]]
    render(<Segmented options={list} />)
    expect(screen.getByRole('radio', { name: 'Library' }).getAttribute('aria-checked')).toBe('true')
  })
  it('keeps the name of the command palette button after a command ran', () => {
    render(<CommandPalette items={items} />)
    const entry = screen.getByRole('button', { name: '命令面板' })
    fireEvent.click(entry)
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' })
    expect(entry.textContent).toBe('命令面板')
  })
  it('opens the dropdown in the top layer so a scrolling table cannot clip it', () => {
    const show = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'showPopover', { value: show, configurable: true })
    try {
      render(<Dropdown items={items} trigger="More" />)
      fireEvent.click(screen.getByRole('button', { name: 'More' }))
      expect(show.mock.contexts).toEqual([screen.getByRole('menu')])
      expect(screen.getByRole('menu').getAttribute('popover')).toBe('manual')
      expect(document.activeElement).toBe(screen.getByRole('menuitemradio', { name: 'Library' }))
    } finally {
      delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover
    }
  })
  it('restores dropdown focus on Escape and dismisses on outside interaction', () => {
    render(<Dropdown items={items} trigger="Choose" />)
    const trigger = screen.getByRole('button', { name: 'Choose' })
    fireEvent.keyDown(trigger, { key: 'ArrowUp' })
    const item = screen.getByRole('menuitemradio', { name: 'Open' })
    expect(document.activeElement).toBe(item)
    fireEvent.keyDown(item, { key: 'Escape' })
    expect(document.activeElement).toBe(trigger)
    fireEvent.click(trigger)
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
  })
  it('restricts numeric actions to valid pages', () => {
    render(
      <ThemeProvider locale="en-US">
        <Pagination total={119} pageSize={10} />
      </ThemeProvider>,
    )
    expect((screen.getByRole('button', { name: 'Previous page' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Page 12' }))
    expect((screen.getByRole('button', { name: 'Next page' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('filters the command list, skips composition and cleans up shortcuts', () => {
    const onChange = vi.fn()
    const { unmount } = render(<CommandPalette items={items} shortcut onChange={onChange} />)
    fireEvent.keyDown(document, { ctrlKey: true, key: 'k' })
    const search = screen.getByRole('combobox')
    fireEvent.change(search, { target: { value: 'open' } })
    fireEvent.keyDown(search, { key: 'Enter', isComposing: true })
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('open')
    expect(screen.queryByRole('dialog')).toBeNull()
    unmount()
    expect(fireEvent.keyDown(document, { key: 'k', ctrlKey: true })).toBe(true)
  })
  it('navigates anchored sections, and detaches container scroll listeners', () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const element = document.createElement('section')
    const remove = vi.spyOn(element, 'removeEventListener')
    const { unmount } = render(
      <>
        <Anchor
          items={[
            { id: 'a', label: 'A' },
            { id: 'b', label: 'B' },
          ]}
        />
        <p id="a" />
        <p id="b" />
        <BackTop target={{ current: element }} threshold={100} />
      </>,
    )
    fireEvent.click(screen.getByRole('link', { name: 'B' }))
    expect(screen.getByRole('link', { name: 'B' }).getAttribute('aria-current')).toBe('location')
    expect(scroll).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button')).toBeNull()
    element.scrollTop = 101
    fireEvent.scroll(element)
    expect(screen.getByRole('button', { name: '回到顶部' })).toBeTruthy()
    unmount()
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function))
  })
})
