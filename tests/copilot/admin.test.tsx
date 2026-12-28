import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { ThemeProvider, type ChatStreamConnection, type ThemePack } from '@loie-ui/react'
import { decodeCharacterPack } from '@loie-ui/characters'
import { toCharacterTheme } from '@loie-ui/characters/theme'
import Copilot from '../../site/copilot'
import type { CopilotAdapter } from '../../site/copilot-session'
import { choices, samplePack } from '../../site/wardrobe/presets'
import frozen from '../portable/fixtures/consumer-0.3'

afterEach(cleanup)

it('keeps the selected row, the note, the running chat and the approval reason independent across skins', async () => {
  const connections: ChatStreamConnection[] = []
  const submit = vi.fn<CopilotAdapter['decide']>(async ({ decision }) => decision)
  const read = vi.fn<CopilotAdapter['readAssignment']>()
  const request = vi.fn<CopilotAdapter['connect']>((_, stream) => {
    connections.push(stream)
  })
  const adapter: CopilotAdapter = {
    createId: () => 'm-' + connections.length,
    connect: request,
    decide: submit,
    readAssignment: read,
  }
  const component = (pack?: ThemePack, dark = false) => (
    <StrictMode>
      <ThemeProvider theme="lyre">
        <ThemeProvider
          pack={pack}
          locale={dark ? 'en-US' : 'zh-CN'}
          mode={dark ? 'dark' : 'light'}
          size={dark ? 'large' : 'small'}
        >
          <Copilot adapter={adapter} />
        </ThemeProvider>
      </ThemeProvider>
    </StrictMode>
  )
  const modern = toCharacterTheme(decodeCharacterPack(await samplePack(choices[1])))
  const view = render(component())
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  const row = (id: string) =>
    view.container.querySelector<HTMLTableRowElement>('[data-row-key="' + id + '"]')!
  const chosen = () => within(row('T-401')).getByRole<HTMLInputElement>('checkbox')
  const conversation = () => screen.getByRole('log')
  const textbox = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })
  const edit = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } })
  click('表格视图')
  const note = textbox('T-401 内部备注')
  fireEvent.click(chosen())
  fireEvent.click(note)
  edit(note, 'internal only')
  expect(chosen().checked).toBe(true)
  expect(row('T-404').getAttribute('aria-current')).toBe('true')
  fireEvent.keyDown(row('T-407'), { key: 'Enter' })
  expect(row('T-407').getAttribute('aria-current')).toBe('true')
  edit(textbox('消息内容'), '成员未同步怎么办')
  click('发送')
  expect(request.mock.calls[0][0]).toEqual({
    ticketId: 'T-407',
    question: '成员未同步怎么办',
    intent: 'steps',
    locale: 'zh-CN',
  })
  expect(JSON.stringify(request.mock.calls[0][0])).not.toMatch(/internal only|401/)
  act(() => connections[0].push(1, '新消息'))
  edit(textbox('消息内容'), '未发的草稿')
  note.focus()
  note.setSelectionRange(1, 5)
  for (const pack of [modern, frozen, undefined, modern]) {
    view.rerender(component(pack, true))
    expect(textbox('T-401 internal note')).toBe(note)
    expect(document.activeElement).toBe(note)
    expect([note.value, note.selectionStart, note.selectionEnd]).toEqual(['internal only', 1, 5])
    expect(chosen().checked).toBe(true)
    expect(textbox('Message').value).toBe('未发的草稿')
    expect(conversation().getAttribute('aria-label')).toContain('T-407')
    expect(connections[0].signal.aborted).toBe(false)
    expect(request).toHaveBeenCalledOnce()
  }
  act(() => connections[0].finish(1))
  expect(conversation().textContent).toContain('新消息')
  edit(textbox('Filter tickets'), '404')
  expect(row('T-401')).toBeNull()
  expect(screen.getByText('Selected 1')).toBeTruthy()
  expect(conversation().getAttribute('aria-label')).toContain('T-407')
  fireEvent.click(row('T-404'))
  expect(textbox('Message').value).toBe('')
  click('Transfer ticket')
  act(() => {
    connections[1].push(1, 'Transfer?')
    connections[1].finish(1)
  })
  edit(within(conversation()).getByRole('textbox'), 'Keep this ticket')
  click('Queue')
  view.rerender(component(frozen))
  expect(screen.getByRole('button', { name: /^T-404.*待审批/ })).toBeTruthy()
  click('表格视图')
  expect(textbox('筛选工单').value).toBe('404')
  edit(textbox('筛选工单'), '')
  expect(chosen().checked).toBe(true)
  expect(textbox('T-401 内部备注').value).toBe('internal only')
  expect(within(conversation()).getByRole<HTMLTextAreaElement>('textbox').value).toBe('Keep this ticket')
  expect(submit).not.toHaveBeenCalled()
  await act(async () => {
    click('拒绝')
  })
  expect(submit).toHaveBeenCalledOnce()
  expect(submit.mock.calls[0][0].ticketId).toBe('T-404')
  expect(read).not.toHaveBeenCalled()
  fireEvent.click(row('T-407'))
  expect(textbox('消息内容').value).toBe('未发的草稿')
  expect(conversation().textContent).not.toContain('Keep this ticket')
  expect(request).toHaveBeenCalledTimes(2)
})
