// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '../../packages/ui/src/provider'
import { examples } from '../../packages/ui/src/special/examples'
import * as Special from '../../packages/ui/src/special'
const {
  Sender,
  MessageFeedback,
  AttachmentList,
  Citation,
  TokenMeter,
  PartyPicker,
  SkillTree,
  QuestCard,
  JournalEntry,
  RewardTrack,
  ConversationList,
  RarityFilter,
  InventoryGrid,
  CollectibleCard,
} = Special

afterEach(cleanup)

describe('AI controls', () => {
  it('matches the public example catalog', () => {
    expect(Object.keys(examples)).toHaveLength(22)
    expect(Object.keys(examples).sort()).toEqual(Object.keys(Special).sort())
  })
  it('sends trimmed text, respects IME, clears uncontrolled drafts and preserves composing text', () => {
    const submit = vi.fn()
    render(<Sender onSend={submit} />)
    const box = screen.getByRole('textbox') as HTMLTextAreaElement
    fireEvent.change(box, { target: { value: '  森林  ' } })
    fireEvent.keyDown(box, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(box, { key: 'Enter', keyCode: 229 })
    fireEvent.keyDown(box, { key: 'Enter', shiftKey: true })
    expect(submit).not.toHaveBeenCalled()
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(submit).toHaveBeenCalledWith('森林')
    expect(box.value).toBe('')
    expect(document.activeElement).toBe(box)
  })
  it('keeps controlled drafts and stops streaming without sending again', () => {
    const submit = vi.fn(),
      stop = vi.fn()
    const { rerender } = render(<Sender value="x" onSend={submit} />)
    fireEvent.click(screen.getByRole('button', { name: '发送' }))
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toEqual('x')
    rerender(<Sender value="x" onSend={submit} busy onStop={stop} />)
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' })
    fireEvent.click(screen.getByRole('button', { name: '停止生成' }))
    expect(submit).toHaveBeenCalledTimes(1)
    expect(stop).toHaveBeenCalledTimes(1)
  })
  it('does not emit unsafe attachment or citation URLs', () => {
    const remove = vi.fn()
    render(
      <ThemeProvider locale="en-US">
        <Citation href="javascript:void(0)" index={1} title="Untrusted" />
        <AttachmentList
          items={[{ id: 'a', name: 'Map', url: 'data:text/html,hello', size: 1536 }]}
          onRemove={remove}
        />
      </ThemeProvider>,
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByText('1.5 KiB')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Remove attachment Map' }))
    expect(remove).toHaveBeenCalledWith('a')
  })
  it('allows undo and changing a feedback vote', () => {
    const change = vi.fn()
    render(<MessageFeedback onChange={change} />)
    const [up, down] = screen.getAllByRole('button')
    for (const button of [up, down, down]) fireEvent.click(button)
    expect(change.mock.calls).toEqual([['up'], ['down'], [null]])
  })
  it('preserves selection across locale switches and accepts a message override', () => {
    const list = (
      <ConversationList
        items={[
          { id: 'a', title: 'A' },
          { id: 'b', title: 'B' },
        ]}
      />
    )
    const { rerender } = render(<ThemeProvider>{list}</ThemeProvider>)
    fireEvent.click(screen.getByText('B'))
    rerender(
      <ThemeProvider locale="fr-FR" messages={{ Conversations: 'Messages' }}>
        {list}
        <TokenMeter used={90} limit={80} />
      </ThemeProvider>,
    )
    expect(screen.getByRole('navigation', { name: 'Messages' })).toBeTruthy()
    expect(screen.getByText('B').closest('button')?.getAttribute('aria-current')).toBe('true')
    expect(screen.getByRole('status').textContent).toBe('Limit exceeded')
  })
})

describe('Adventure controls', () => {
  const items = [
    { id: 'a', title: 'A' },
    { id: 'b', title: 'B' },
  ]
  it('enforces party capacity and allows deselection', () => {
    render(<PartyPicker limit={1} items={items} />)
    const [first, second] = screen.getAllByRole('checkbox') as HTMLInputElement[]
    fireEvent.click(first)
    expect(second.disabled).toBe(true)
    fireEvent.click(first)
    expect(second.disabled).toBe(false)
  })
  it('requires prerequisites and blocks removing learned dependencies', () => {
    render(<SkillTree items={[items[0], { ...items[1], requires: ['a'] }]} />)
    const [a, b] = screen.getAllByRole('button') as HTMLButtonElement[]
    expect(b.disabled).toBe(true)
    fireEvent.click(a)
    fireEvent.click(b)
    expect(a.disabled).toBe(true)
    fireEvent.click(b)
    expect(a.disabled).toBe(false)
  })
  it('prevents unearned and duplicate claims', () => {
    const claim = vi.fn()
    render(
      <RewardTrack
        progress={10}
        items={items.map((item, i) => ({ ...item, threshold: i * 10 + 10 }))}
        onClaim={claim}
      />,
    )
    const [a, b] = screen.getAllByRole('button')
    fireEvent.click(a)
    fireEvent.click(a)
    fireEvent.click(b)
    expect(claim.mock.calls).toEqual([['a']])
  })
  it('updates quest progress and inventory details from user input', () => {
    render(
      <>
        <QuestCard title="Route" steps={items} />
        <InventoryGrid items={[{ id: 'x', name: 'Map', description: 'Compass route' }]} />
      </>,
    )
    fireEvent.click(screen.getByLabelText('B'))
    expect(screen.getByRole('progressbar').getAttribute('value')).toBe('1')
    fireEvent.click(screen.getByRole('button', { name: 'Map' }))
    expect(screen.getByRole('status').textContent).toBe('Compass route')
  })
  it('allows keyboard-accessible star selection and bookmarks', () => {
    const tier = vi.fn()
    render(
      <ThemeProvider locale="en-US">
        <RarityFilter onChange={tier} />
        <CollectibleCard title="Map" />
      </ThemeProvider>,
    )
    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }))
    expect(tier).toHaveBeenCalledWith(4)
    const favorite = screen.getByRole('button', { name: 'Bookmark Map' })
    fireEvent.click(favorite)
    expect(favorite.getAttribute('aria-pressed')).toBe('true')
  })
  it('uses calendar days consistently across server and client time zones', () => {
    render(
      <ThemeProvider locale="en-US">
        <JournalEntry title="Map" date="2026-01-01">
          Day one
        </JournalEntry>
      </ThemeProvider>,
    )
    expect(screen.getByText('Jan 1, 2026').getAttribute('datetime')).toEqual('2026-01-01')
  })
})

it('hands focus back to the draft only when a focused Stop control disappears', () => {
  const app = (busy: boolean) => (
    <>
      <Sender value="draft" busy={busy} onStop={() => {}} />
      <button>Outside</button>
    </>
  )
  const ui = render(app(true))
  const stop = () => screen.getByRole('button', { name: '停止生成' })
  const outside = screen.getByRole('button', { name: 'Outside' })
  stop().focus()
  ui.rerender(app(false))
  expect(document.activeElement).toBe(screen.getByRole('textbox'))
  ui.rerender(app(true))
  stop().focus()
  outside.focus()
  ui.rerender(app(false))
  expect(document.activeElement).toBe(outside)
})
