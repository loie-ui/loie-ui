// @vitest-environment jsdom
import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PartyPicker, QuestCard, RarityFilter } from '../../packages/ui/src/special'

afterEach(cleanup)

const items = [
  { id: 'a', title: 'A' },
  { id: 'b', title: 'B' },
]

function verify(form: HTMLFormElement, tier: number, member: string | null) {
  expect(new FormData(form).get('star')).toBe(String(tier))
  expect(
    form.querySelector<HTMLInputElement>('.au-x-rarity label[data-selected=true] input')?.value,
  ).toBe(String(tier))
  const party = form.querySelectorAll<HTMLInputElement>('.au-x-party input')
  const quest = form.querySelectorAll<HTMLInputElement>('.au-x-quest input')
  for (const [i, item] of items.entries()) {
    const selected = member === item.id
    expect(party[i].checked).toBe(selected)
    expect(party[i].closest('label')?.dataset.selected).toBe(String(selected))
    expect(party[i].disabled).toBe(member !== null && !selected)
    expect(quest[i].checked).toBe(selected)
  }
  expect(form.querySelector('progress')?.value).toBe(member === null ? 0 : 1)
}

it('keeps controlled ratings, party members and quest steps on native reset', async () => {
  const change = vi.fn()
  const fixture = (tier: 0 | 1 | 4, value: string[]) => (
    <StrictMode>
      <form>
        <RarityFilter value={tier} name="star" onChange={change} />
        <PartyPicker items={items} limit={1} value={value} onChange={change} />
        <QuestCard title="Walk" steps={items} value={value} onChange={change} />
      </form>
    </StrictMode>
  )
  const { container, rerender } = render(fixture(1, ['a']))
  const form = container.querySelector('form')!
  rerender(fixture(4, ['b']))
  form.reset()
  verify(form, 4, 'b')
  rerender(fixture(0, []))
  await act(async () => form.reset())
  verify(form, 0, null)
  expect(change).not.toHaveBeenCalled()
})

it('resets uncontrolled choices to their defaults without emitting user changes', async () => {
  const change = vi.fn()
  const { container } = render(
    <StrictMode>
      <form>
        <RarityFilter defaultValue={1} name="star" onChange={change} />
        <PartyPicker items={items} limit={1} defaultValue={['a']} onChange={change} />
        <QuestCard title="Walk" steps={[{ ...items[0], done: true }, items[1]]} onChange={change} />
      </form>
    </StrictMode>,
  )
  const form = container.querySelector('form')!
  fireEvent.click(form.querySelector('.au-x-rarity input[value="4"]')!)
  for (const input of form.querySelectorAll('.au-x-party input, .au-x-quest input'))
    fireEvent.click(input)
  verify(form, 4, 'b')
  change.mockClear()
  form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
  await act(async () => form.reset())
  verify(form, 4, 'b')
  await act(async () => form.reset())
  verify(form, 1, 'a')
  expect(change).not.toHaveBeenCalled()
})

it('uses updated defaults only on the next reset and preserves another form', async () => {
  const fixture = (initial: 0 | 5, ids: string[]) => (
    <>
      <form>
        <RarityFilter name="star" defaultValue={initial} />
        <PartyPicker items={items} limit={1} defaultValue={ids} />
        <QuestCard title="Walk" steps={items.map((item) => ({ ...item, done: ids.includes(item.id) }))} />
      </form>
      <form>
        <RarityFilter name="star" defaultValue={1} />
      </form>
    </>
  )
  const { container, rerender } = render(fixture(0, []))
  const [form, other] = container.querySelectorAll('form')
  fireEvent.click(other.querySelector('input[value="3"]')!)
  rerender(fixture(5, ['a']))
  verify(form, 0, null)
  await act(async () => form.reset())
  verify(form, 5, 'a')
  expect(new FormData(other).get('star')).toBe('3')
})
