import React from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ThemeProvider } from '@loie-ui/react'
import { apps } from '../../site/examples'
import { findSources } from '../../site/examples/knowledge'

afterEach(cleanup)
const change = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } })
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

describe('templates', () => {
  it('attaches a reply to the newly created post and clears the composer', () => {
    render(
      <ThemeProvider>
        <apps.community />
      </ThemeProvider>,
    )
    const title = '雨天的咖啡馆'
    change(screen.getByLabelText('标题'), title)
    change(screen.getByLabelText('正文'), '今天窗边只剩一个座位。')
    click('发布到广场')
    expect(screen.getByText(title)).toBeTruthy()
    click('回复 0')
    const reply = screen.getByLabelText<HTMLInputElement>('写回复')
    change(reply, '我也在')
    click('发送')
    expect(reply.value).toBe('')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '发送' }).disabled).toBe(true)
    expect(screen.getAllByText('我也在')).toHaveLength(1)
    click('回复 1')
    expect(screen.queryByText('我也在')).toBeNull()
    click('回复 1')
    expect(screen.getAllByText('我也在')).toHaveLength(1)
  })

  it('preserves SKU across two edits and filters only the new and existing empty rows', () => {
    render(
      <ThemeProvider>
        <apps.inventory />
      </ThemeProvider>,
    )
    const search = screen.getByLabelText('搜索物品')
    change(search, 'SK-089')
    const row = () => within(screen.getByRole('row', { name: /SK-089/ }))
    expect(row().getByText('充足')).toBeTruthy()
    for (const [current, next, label] of [
      ['21', '15', '偏低'],
      ['15', '0', '缺货'],
    ]) {
      click('编辑 SK-089')
      const form = within(screen.getByRole('dialog'))
      const sku = form.getByLabelText<HTMLInputElement>('SKU')
      expect(sku.readOnly).toBe(true)
      expect(sku.value).toBe('SK-089')
      expect(form.getByLabelText<HTMLInputElement>('中文名称').value).toBe('写生本')
      const stock = form.getByLabelText<HTMLInputElement>('库存')
      expect(stock.value).toBe(current)
      change(stock, next)
      fireEvent.click(form.getByRole('button', { name: '保存' }))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(row().getByText(label)).toBeTruthy()
    }
    change(search, '')
    fireEvent.click(screen.getByLabelText('按库存筛选'))
    const options = within(screen.getByRole('listbox'))
    fireEvent.click(options.getByRole('option', { name: '缺货' }))
    const table = within(screen.getByRole('table'))
    expect(table.getAllByRole('row')).toHaveLength(3)
    for (const code of ['SK-089', 'LS-029']) {
      const result = within(table.getByRole('row', { name: new RegExp(code) }))
      expect(result.getByText('0')).toBeTruthy()
      expect(result.getByText('缺货')).toBeTruthy()
    }
  })

  it('posts, replies and keeps user copy intact across locale changes', () => {
    const { rerender } = render(
      <ThemeProvider>
        <apps.community />
      </ThemeProvider>,
    )
    change(screen.getByLabelText('标题'), 'Sunday walk')
    change(screen.getByLabelText('正文'), 'Bring a camera.')
    click('发布到广场')
    rerender(
      <ThemeProvider locale="en-US" theme="lyre" mode="dark">
        <apps.community />
      </ThemeProvider>,
    )
    expect(screen.getByText('Sunday walk')).toBeTruthy()
    click('Replies 0')
    change(screen.getByLabelText('Write a reply'), 'See you there')
    click('Send')
    expect(screen.getByText('See you there')).toBeTruthy()
    click('Like 0')
    click('Liked 1')
    expect(screen.getByText('Sunday walk')).toBeTruthy()
  })
  it('bookmarks a filtered essay and restores all essays after removal', () => {
    render(
      <ThemeProvider locale="en-US">
        <apps.blog />
      </ThemeProvider>,
    )
    change(screen.getByLabelText('Search essays'), 'snow ridge')
    expect(screen.getByRole('heading', { name: 'Bells on the mountain road' })).toBeTruthy()
    click('Bookmark')
    click('Saved 1')
    click('Remove bookmark')
    expect(screen.getByText('No essays found')).toBeTruthy()
    click('View all')
    expect(screen.getByRole('heading', { name: 'When the wind crossed the wall' })).toBeTruthy()
  })
  it('stays within the filtered gallery when moving between works', () => {
    render(
      <ThemeProvider locale="en-US">
        <apps.portfolio />
      </ThemeProvider>,
    )
    click('Places')
    click(/After the bell/)
    expect(screen.getByRole('dialog', { name: 'After the bell' })).toBeTruthy()
    click(/Next/)
    expect(screen.getByRole('dialog', { name: 'A letter to the valley' })).toBeTruthy()
    click('Close')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('supports bilingual local retrieval with a verifiable source and an empty result', () => {
    expect(findSources('周末开门吗？')).toEqual([0])
    expect(findSources('can I renew my books?')).toEqual([1])
    expect(findSources('astronomy')).toEqual([])
    const { rerender } = render(
      <ThemeProvider>
        <apps.knowledge />
      </ThemeProvider>,
    )
    click('我可以续借几次？')
    rerender(
      <ThemeProvider locale="en-US" theme="amber">
        <apps.knowledge />
      </ThemeProvider>,
    )
    const log = within(screen.getByRole('log'))
    expect(log.getByText('Can I renew a loan?')).toBeTruthy()
    expect(log.getByText('[2] Reader guide · Loans')).toBeTruthy()
    change(screen.getByLabelText('Message'), 'astronomy')
    click('Send')
    expect(log.getByText(/could not find/)).toBeTruthy()
    click('Clear chat')
    expect(log.queryByText('astronomy')).toBeNull()
  })
  it('edits and creates inventory, preserving selection and rejecting duplicate SKU codes', () => {
    render(
      <ThemeProvider locale="en-US">
        <apps.inventory />
      </ThemeProvider>,
    )
    change(screen.getByLabelText('Search items'), 'CP-036')
    fireEvent.click(screen.getByLabelText('Select row CP-036'))
    click('Edit CP-036')
    const panel = within(screen.getByRole('dialog'))
    change(panel.getByLabelText('In stock'), '7')
    click('Save')
    expect(within(screen.getByRole('table')).getByText('Low')).toBeTruthy()
    expect(screen.getByText('$185.50', { exact: false })).toBeTruthy()
    click(/Add item/)
    const sku = screen.getByLabelText('SKU')
    change(sku, 'cp-036')
    change(screen.getByLabelText('English name'), 'New tent')
    click('Save')
    expect(screen.getByRole('alert').textContent).toMatch(/already exists/)
    change(sku, 'tn-401')
    click('Save')
    expect(screen.getByText('TN-401')).toBeTruthy()
    expect(screen.getByText('New tent')).toBeTruthy()
    expect((screen.getByLabelText('Select row CP-036') as HTMLInputElement).checked).toBe(true)
  })
})
