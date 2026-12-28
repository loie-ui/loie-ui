import { StrictMode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@loie-ui/react'
import Workbench from '../../examples/personal-workbench/Workbench'

const key = 'loie.personal-workbench.tasks.v1'
const renderTasks = (english = false) => (
  <StrictMode>
    <ThemeProvider
      theme={english ? 'tide' : 'clover'}
      mode={english ? 'dark' : 'light'}
      locale={english ? 'en-US' : 'zh-CN'}
    >
      <Workbench />
    </ThemeProvider>
  </StrictMode>
)
const input = () => screen.getByRole<HTMLInputElement>('textbox')
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const filter = (name: string) => fireEvent.click(screen.getByRole('radio', { name }))
const task = (name: string) => screen.getByRole<HTMLInputElement>('checkbox', { name })
const type = (value: string) => fireEvent.change(input(), { target: { value } })
const add = (title: string) => {
  type(title)
  click('添加')
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  localStorage.removeItem(key)
})

it('adds only real tasks, filters completed work, undoes changes and restores from this browser', () => {
  const view = render(renderTasks())
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  add('    ')
  expect(localStorage.getItem(key)).toBeNull()
  add('  周末买咖啡豆  ')
  add('更新交接记录')
  fireEvent.click(task('更新交接记录'))
  filter('已完成')
  expect(task('更新交接记录').checked).toBe(true)
  expect(screen.queryByText('周末买咖啡豆')).toBeNull()
  click('撤销')
  expect(screen.queryByRole('checkbox')).toBeNull()
  filter('未完成')
  expect(task('更新交接记录').checked).toBe(false)
  fireEvent.click(task('周末买咖啡豆'))
  view.unmount()
  render(renderTasks())
  expect(task('周末买咖啡豆').checked).toBe(true)
  expect(task('更新交接记录').checked).toBe(false)
  expect(screen.getAllByRole('checkbox')).toHaveLength(2)
})

it('keeps the live draft, checkmarks and filter through locale and appearance changes', () => {
  const view = render(renderTasks())
  add('核对报价')
  add('联系客户')
  fireEvent.click(task('核对报价'))
  filter('已完成')
  type('尚未提交的草稿')
  input().focus()
  input().setSelectionRange(1, 4)
  const node = input()
  const write = vi.spyOn(Storage.prototype, 'setItem')
  view.rerender(renderTasks(true))
  expect(screen.getByRole('heading', { name: 'My tasks' })).toBeTruthy()
  expect(screen.getByRole('radio', { name: 'Done', checked: true })).toBeTruthy()
  expect(task('核对报价').checked).toBe(true)
  expect(screen.queryByText('联系客户')).toBeNull()
  expect(input()).toBe(node)
  expect(document.activeElement).toBe(node)
  expect([node.value, node.selectionStart, node.selectionEnd]).toEqual(['尚未提交的草稿', 1, 4])
  expect(write).not.toHaveBeenCalled()
  expect(localStorage.getItem(key)).not.toContain('尚未提交的草稿')
})

it('can remove and undo a single task even if another has identical text', () => {
  render(renderTasks())
  add('Call')
  add('Call')
  const tasks = () => screen.getAllByRole<HTMLInputElement>('checkbox', { name: 'Call' })
  fireEvent.click(tasks()[0])
  fireEvent.click(screen.getAllByRole('button', { name: '删除 Call' })[1])
  expect(task('Call').checked).toBe(true)
  click('撤销')
  expect(tasks().map((field) => field.checked)).toEqual([true, false])
})

it('never overwrites an unreadable list when the user continues in this tab', () => {
  const broken = '[{"id":1,"title":"A","done":false},{"id":1,"title":"B","done":false}]'
  localStorage.setItem(key, broken)
  const write = vi.spyOn(Storage.prototype, 'setItem')
  render(renderTasks())
  expect(screen.getByRole('alert').textContent).toContain('无法读取')
  click('仅在本页使用')
  add('临时工作')
  expect(task('临时工作')).toBeTruthy()
  expect(screen.getByText(/刷新后/)).toBeTruthy()
  expect(localStorage.getItem(key)).toBe(broken)
  expect(write).not.toHaveBeenCalled()
})

it('retries reading after a storage failure and saves the current list after a quota failure', () => {
  localStorage.setItem(key, JSON.stringify([{ id: 1, title: 'Earlier', done: false }]))
  const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError')
  })
  render(renderTasks())
  expect(screen.getByRole('alert').textContent).toContain('无法读取')
  read.mockRestore()
  click('重新读取')
  expect(task('Earlier')).toBeTruthy()
  const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Quota', 'QuotaExceededError')
  })
  add('Later')
  fireEvent.click(task('Later'))
  expect(screen.getByRole('alert').textContent).toContain('未能保存')
  expect(localStorage.getItem(key)).not.toContain('Later')
  write.mockRestore()
  click('重试保存')
  expect(screen.queryByRole('alert')).toBeNull()
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual([
    { id: 2, title: 'Later', done: true },
    { id: 1, title: 'Earlier', done: false },
  ])
})

it('keeps an intervening browser edit intact and does not write during server rendering', () => {
  const read = vi.spyOn(Storage.prototype, 'getItem')
  const write = vi.spyOn(Storage.prototype, 'setItem')
  expect(renderToString(renderTasks())).toContain('我的待办')
  expect(read).not.toHaveBeenCalled()
  expect(write).not.toHaveBeenCalled()
  render(renderTasks())
  const incoming = JSON.stringify([{ id: 1, title: 'Changed elsewhere', done: true }])
  localStorage.setItem(key, incoming)
  add('My task')
  expect(screen.getByRole('alert').textContent).toContain('其他页面')
  expect(localStorage.getItem(key)).toBe(incoming)
  expect(task('My task')).toBeTruthy()
})
