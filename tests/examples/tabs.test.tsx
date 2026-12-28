import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { Tabs, ThemeProvider, type TabsProps } from '@loie-ui/react'

afterEach(cleanup)

const items: TabsProps['items'] = [
  { label: 'Archive', value: 'closed', disabled: true, children: 'Archived items' },
  { label: 'Inbox', value: 'inbox', children: <input aria-label="Draft" /> },
  { label: 'Review', value: 'review', children: 'Awaiting review' },
]
const tab = (name: string) => screen.getByRole('tab', { name })
const entry = () => screen.queryAllByRole('tab').filter((el) => el.tabIndex === 0)
const selected = () => screen.queryByRole('tab', { selected: true })

it('keeps an unknown controlled value separate from the first keyboard entry', () => {
  const change = vi.fn()
  const view = render(<Tabs items={items} value="removed" onChange={change} />)
  expect(selected()).toBeNull()
  expect(screen.queryByRole('tabpanel')).toBeNull()
  expect(screen.getByRole('status').textContent).toBe('没有匹配的内容')
  expect(entry()).toEqual([tab('Inbox')])
  expect(change).not.toHaveBeenCalled()
  act(() => tab('Inbox').focus())
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(tab('Inbox'))
  expect(change.mock.calls).toEqual([['inbox']])
  expect(selected()).toBeNull()
  view.rerender(<Tabs items={items} value="inbox" onChange={change} />)
  expect(selected()).toBe(tab('Inbox'))
  expect(screen.queryByRole('status')).toBeNull()
  const panel = screen.getByRole('tabpanel', { name: 'Inbox' })
  expect(panel.id).toBe(tab('Inbox').getAttribute('aria-controls'))
  expect(panel.getAttribute('aria-labelledby')).toBe(tab('Inbox').id)
  fireEvent.click(tab('Inbox'))
  expect(change).toHaveBeenCalledOnce()
})

it('distinguishes loading, missing and matched panels without losing nested drafts on a theme change', () => {
  const change = vi.fn()
  const tree = (value: string, loading = false, english = false) => (
    <ThemeProvider theme="tide">
      <ThemeProvider theme={english ? 'amber' : 'clover'} locale={english ? 'en-US' : 'zh-CN'}>
        <Tabs items={items} value={value} variant="card" loading={loading} onChange={change} />
      </ThemeProvider>
    </ThemeProvider>
  )
  const view = render(tree('inbox'))
  const input = screen.getByRole<HTMLInputElement>('textbox')
  fireEvent.change(input, { target: { value: '手记草稿' } })
  act(() => input.focus())
  view.rerender(tree('inbox', true))
  expect(document.activeElement).toBe(input)
  expect(screen.getByRole('tablist').getAttribute('aria-busy')).toBe('true')
  view.rerender(tree('missing', true))
  expect(screen.queryByRole('tabpanel')).toBeNull()
  expect(screen.getByRole('status').textContent).toBe('加载中')
  expect(document.activeElement).toBe(tab('Inbox'))
  view.rerender(tree('missing', false, true))
  expect(screen.getByRole('status').textContent).toBe('No matching content')
  view.rerender(tree('inbox', false, true))
  expect(screen.getByRole('textbox')).toBe(input)
  expect(input.value).toBe('手记草稿')
  expect(change).not.toHaveBeenCalled()
})

it('unmounts inactive content on an unmatched value only when requested', () => {
  const view = render(<Tabs items={items} value="inbox" destroyInactive />)
  const prior = screen.getByRole('textbox')
  fireEvent.change(prior, { target: { value: 'discard' } })
  view.rerender(<Tabs items={items} value="old" destroyInactive />)
  expect(prior.isConnected).toBe(false)
  expect(screen.queryByRole('tabpanel')).toBeNull()
  view.rerender(<Tabs items={items} value="inbox" destroyInactive />)
  expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('')
})

it('shows an explicitly selected disabled tab and keeps focus on an enabled tab', () => {
  const change = vi.fn()
  const view = render(<Tabs items={items} value="closed" onChange={change} />)
  expect(selected()).toBe(tab('Archive'))
  expect(screen.getByRole('tabpanel').textContent).toBe('Archived items')
  expect(entry()).toEqual([tab('Inbox')])
  fireEvent.click(tab('Archive'))
  expect(change).not.toHaveBeenCalled()
  view.rerender(<Tabs items={items.slice(0, 1)} value="closed" onChange={change} />)
  expect(entry()).toHaveLength(0)
  expect(selected()).toBe(tab('Archive'))
  view.rerender(<Tabs items={items.slice(0, 1)} value="gone" onChange={change} />)
  expect(selected()).toBeNull()
  expect(entry()).toHaveLength(0)
  expect(screen.queryByRole('tabpanel')).toBeNull()
  expect(change).not.toHaveBeenCalled()
})

it('selects the first enabled tab when uncontrolled items arrive and treats empty string as a real key', () => {
  const change = vi.fn()
  const list = [...items, { value: '', label: 'Empty key', children: 'Empty content' }]
  const view = render(<Tabs items={[]} onChange={change} loading />)
  expect(screen.getByRole('status').textContent).toBe('加载中')
  expect(entry()).toHaveLength(0)
  view.rerender(<Tabs items={items.slice(0, 1)} onChange={change} />)
  expect(screen.getByRole('status').textContent).toBe('暂无可用选项卡')
  expect(entry()).toHaveLength(0)
  view.rerender(<Tabs items={list} onChange={change} />)
  expect(selected()).toBe(tab('Inbox'))
  fireEvent.click(tab('Inbox'))
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(tab('Empty key'))
  expect(selected()).toBe(tab('Empty key'))
  expect(change.mock.calls).toEqual([['']])
  view.rerender(<Tabs items={items} onChange={change} />)
  expect(selected()).toBe(tab('Inbox'))
  expect(change).toHaveBeenCalledOnce()
})

it('recovers focus when the current tab disappears without changing the selection or taking outside focus', () => {
  const change = vi.fn()
  const tree = (options: TabsProps['items']) => (
    <>
      <button>Elsewhere</button>
      <Tabs items={options} value="review" onChange={change} />
    </>
  )
  const view = render(tree(items))
  act(() => tab('Review').focus())
  view.rerender(tree(items.slice(0, 2)))
  expect(selected()).toBeNull()
  expect(document.activeElement).toBe(tab('Inbox'))
  const outside = screen.getByRole('button', { name: 'Elsewhere' })
  act(() => outside.focus())
  view.rerender(tree([]))
  view.rerender(tree(items))
  expect(document.activeElement).toBe(outside)
  expect(selected()).toBe(tab('Review'))
  expect(change).not.toHaveBeenCalled()
})

it('respects RTL and vertical movement even while awaiting a matching controlled value', () => {
  const change = vi.fn()
  const tree = (position: 'top' | 'left') => (
    <ThemeProvider dir="rtl" locale="en-US">
      <Tabs items={items} position={position} variant="pill" value="missing" onChange={change} />
    </ThemeProvider>
  )
  const view = render(tree('top'))
  fireEvent.keyDown(tab('Inbox'), { key: 'ArrowLeft' })
  expect(document.activeElement).toBe(tab('Review'))
  expect(selected()).toBeNull()
  expect(entry()).toEqual([tab('Review')])
  view.rerender(tree('left'))
  fireEvent.keyDown(tab('Review'), { key: 'ArrowDown' })
  expect(document.activeElement).toBe(tab('Inbox'))
  expect(screen.getByRole('tablist').getAttribute('aria-orientation')).toBe('vertical')
  fireEvent.keyDown(tab('Inbox'), { key: 'End' })
  fireEvent.keyDown(tab('Review'), { key: 'Home' })
  expect(change.mock.calls).toEqual([['review'], ['inbox'], ['review'], ['inbox']])
})

it('uses the focused tab as the only tab stop until leaving a delayed controlled selection', () => {
  const change = vi.fn()
  render(<Tabs value="inbox" items={items} onChange={change} />)
  const first = tab('Inbox')
  const last = tab('Review')
  act(() => first.focus())
  fireEvent.keyDown(first, { key: 'ArrowRight' })
  expect(entry()).toEqual([last])
  expect(selected()).toBe(first)
  expect(change.mock.calls).toEqual([['review']])
  act(() => last.blur())
  expect(entry()).toEqual([first])
})

it('does not show a false panel on the server or ignore a delayed controlled choice', () => {
  const tree = (options: TabsProps['items']) => (
    <ThemeProvider locale="en-US">
      <Tabs items={options} value="review" destroyInactive />
    </ThemeProvider>
  )
  const initial = items.slice(0, 2)
  const html = renderToString(tree(initial))
  expect(html).toContain('No matching content')
  expect(html).not.toContain('aria-selected="true"')
  const view = render(tree(initial))
  expect(screen.queryByRole('tabpanel')).toBeNull()
  view.rerender(tree(items))
  expect(screen.getByRole('tabpanel').textContent).toBe('Awaiting review')
  expect(entry()).toEqual([tab('Review')])
})
