import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { CommandPalette, Image, Modal, Notification, ThemeProvider, Toast } from '@loie-ui/react'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const notice = (text: string) =>
  screen.getByText(text).closest<HTMLElement>('.au-toast, .au-notification')!

it('raises a notice inside the open modal, where it can still be dismissed', () => {
  const dismissed = vi.fn()
  const cancelled = vi.fn()
  render(
    <ThemeProvider theme="tide">
      <Modal title="改价" open onCancel={cancelled}>
        新价格
      </Modal>
      <Toast type="error" message="价格没有保存" duration={0} onClose={dismissed} />
    </ThemeProvider>,
  )
  const dialog = screen.getByRole('dialog', { name: '改价' })
  expect(dialog.contains(notice('价格没有保存'))).toBe(true)
  fireEvent.click(within(notice('价格没有保存')).getByRole('button', { name: '关闭' }))
  expect(dismissed).toHaveBeenCalledOnce()
  expect(cancelled).not.toHaveBeenCalled()
  expect(screen.queryByText('价格没有保存')).toBeNull()
})

it('follows the topmost surface and only counts the time that is left', () => {
  vi.useFakeTimers()
  const closed = vi.fn()
  const tree = (outer: boolean, inner: boolean) => (
    <ThemeProvider>
      <Modal title="项目" open={outer}>
        <Modal title="权限" open={inner}>
          成员
        </Modal>
      </Modal>
      <Toast message="已保存" duration={900} onClose={closed} />
    </ThemeProvider>
  )
  const view = render(tree(false, false))
  const home = () => notice('已保存').closest('dialog')?.querySelector('h2')?.textContent
  expect(home()).toBeUndefined()
  act(() => vi.advanceTimersByTime(300))
  view.rerender(tree(true, false))
  expect(home()).toBe('项目')
  view.rerender(tree(true, true))
  expect(home()).toBe('权限')
  act(() => vi.advanceTimersByTime(300))
  view.rerender(tree(true, false))
  expect(home()).toBe('项目')
  view.rerender(tree(false, false))
  expect(home()).toBeUndefined()
  // 600 ms are gone. Four moves have not given any of them back.
  act(() => vi.advanceTimersByTime(299))
  expect(closed).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(1))
  expect(closed).toHaveBeenCalledOnce()
})

it('starts the time over after a hover, also when the surface leaves under the pointer', () => {
  vi.useFakeTimers()
  const closed = vi.fn()
  const tree = (open: boolean) => (
    <ThemeProvider>
      <Modal title="项目" open={open}>
        内容
      </Modal>
      <Toast message="已保存" duration={900} onClose={closed} />
    </ThemeProvider>
  )
  const view = render(tree(true))
  act(() => vi.advanceTimersByTime(600))
  fireEvent.mouseEnter(notice('已保存'))
  act(() => vi.advanceTimersByTime(5000))
  view.rerender(tree(false))
  act(() => vi.advanceTimersByTime(899))
  expect(closed).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(1))
  expect(closed).toHaveBeenCalledOnce()
})

it('survives a dialog that is gone by the time the notice appears', () => {
  // A real browser throws here, which used to unmount the whole application.
  const show = vi.fn(function (this: HTMLElement) {
    if (!this.isConnected) throw new DOMException('Invalid on disconnected popover elements.')
  })
  Object.defineProperty(HTMLElement.prototype, 'showPopover', { value: show, configurable: true })
  const { matches } = Element.prototype
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector) {
    return selector !== ':popover-open' && matches.call(this, selector)
  })
  try {
    function App() {
      const [done, finish] = useState(false)
      return (
        <ThemeProvider>
          <p>原页面</p>
          {!done && (
            <Modal title="改价" open onOk={() => finish(true)}>
              新价格
            </Modal>
          )}
          {done && <Toast message="已保存" duration={0} />}
        </ThemeProvider>
      )
    }
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: '确定' }))
    expect(screen.getByText('原页面')).toBeTruthy()
    expect(notice('已保存').closest('dialog')).toBeNull()
    expect(document.body.contains(notice('已保存'))).toBe(true)
  } finally {
    delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover
  }
})

it('returns to the page when a preview is taken away while its image stays', () => {
  const open = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  })
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { value: open, configurable: true })
  try {
    const tree = (preview: boolean, message?: string) => (
      <ThemeProvider>
        <Image src="https://example.com/a.png" alt="封面" preview={preview} />
        <Toast message="先来的" duration={0} />
        {message && <Toast message={message} duration={0} />}
      </ThemeProvider>
    )
    const view = render(tree(true))
    fireEvent.click(screen.getByRole('button', { name: '放大 封面' }))
    expect(notice('先来的').closest('dialog')).toBe(screen.getByRole('dialog', { name: '封面' }))
    view.rerender(tree(false))
    view.rerender(tree(false, '后来的'))
    for (const text of ['先来的', '后来的']) {
      expect(notice(text).closest('dialog')).toBeNull()
      expect(document.body.contains(notice(text))).toBe(true)
    }
  } finally {
    delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).showModal
  }
})

it('keeps notices waiting that would end below the screen, without using up their time', () => {
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(300)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    right: 300,
  } as DOMRect)
  expect(window.innerHeight).toBe(768)
  render(
    <ThemeProvider>
      <Toast message="第一条" duration={0} />
      <Toast message="第二条" duration={500} />
      <Toast message="第三条" duration={500} />
    </ThemeProvider>,
  )
  const waits = (text: string) => notice(text).hasAttribute('data-waiting')
  expect(['第一条', '第二条', '第三条'].map(waits)).toEqual([false, false, true])
  act(() => vi.advanceTimersByTime(499))
  expect(waits('第三条')).toBe(true)
  act(() => vi.advanceTimersByTime(1))
  expect(screen.queryByText('第二条')).toBeNull()
  expect(waits('第三条')).toBe(false)
  act(() => vi.advanceTimersByTime(499))
  expect(screen.getByText('第三条')).toBeTruthy()
  act(() => vi.advanceTimersByTime(1))
  expect(screen.queryByText('第三条')).toBeNull()
})

it('keeps the theme of the provider that raised the notice', () => {
  render(
    <ThemeProvider theme="amber">
      <Modal title="设置" open>
        内容
      </Modal>
      <ThemeProvider theme="tide" mode="dark" locale="en-US">
        <Toast message="Saved" duration={0} />
      </ThemeProvider>
    </ThemeProvider>,
  )
  const scope = notice('Saved').closest<HTMLElement>('.au-root')!
  expect(scope.dataset).toMatchObject({ theme: 'tide', mode: 'dark' })
  expect(within(notice('Saved')).getByRole('button', { name: 'Close' })).toBeTruthy()
})

it('also moves above the command palette', () => {
  render(
    <ThemeProvider>
      <CommandPalette open items={[{ label: '新建', value: 'new' }]} />
      <Toast message="网络断开" duration={0} />
    </ThemeProvider>,
  )
  expect(notice('网络断开').closest('dialog')).toBe(screen.getByRole('dialog', { name: '命令面板' }))
})

it('stacks notices that would share a column and closes each one on its own', () => {
  // jsdom has no layout. Toasts are centred, notifications sit at the end edge.
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(50)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const end = this.classList.contains('au-notification')
    return { left: end ? 900 : 400, right: end ? 1245 : 600 } as DOMRect
  })
  const tree = (modal: boolean) => (
    <ThemeProvider>
      <Modal title="改价" open={modal}>
        新价格
      </Modal>
      <Toast message="第一条" duration={0} />
      <Toast message="第二条" duration={0} />
      <Notification message="右侧" duration={0} />
    </ThemeProvider>
  )
  const view = render(tree(false))
  const top = (text: string) => parseFloat(notice(text).style.top)
  expect(top('第一条')).toBe(18)
  expect(top('第二条')).toBeGreaterThanOrEqual(18 + 50)
  expect(top('右侧')).toBe(18)
  view.rerender(tree(true))
  expect(top('第二条')).toBeGreaterThanOrEqual(18 + 50)
  fireEvent.click(within(notice('第一条')).getByRole('button', { name: '关闭' }))
  expect(screen.queryByText('第一条')).toBeNull()
  expect(top('第二条')).toBe(18)
  fireEvent.click(within(notice('第二条')).getByRole('button', { name: '关闭' }))
  expect(screen.queryByText('第二条')).toBeNull()
  expect(screen.getByRole('dialog', { name: '改价' })).toBeTruthy()
})

it('separates the modal host and the notice queue by document, even with a shared React instance', () => {
  const frame = document.createElement('iframe')
  document.body.append(frame)
  const doc = frame.contentDocument!
  const node = doc.body.appendChild(doc.createElement('div'))
  const tree = (name: string, open: boolean) => (
    <ThemeProvider>
      <Modal open={open} title={name}>
        详情
      </Modal>
      <Toast duration={0} message={name + '保存失败'} />
    </ThemeProvider>
  )
  const parent = render(tree('外层', true))
  const child = render(tree('预览', false), { container: node })
  try {
    expect(doc.querySelector('.au-toast')?.textContent).toBe('预览保存失败')
    child.rerender(tree('预览', true))
    expect(doc.querySelector('dialog .au-toast')?.textContent).toBe('预览保存失败')
    expect(document.querySelector('dialog .au-toast')?.textContent).toBe('外层保存失败')
    parent.rerender(tree('外层', false))
    expect(document.querySelector('.au-toast')?.textContent).toBe('外层保存失败')
    expect(doc.querySelectorAll('.au-toast')).toHaveLength(1)
  } finally {
    child.unmount()
    frame.remove()
  }
})

it.each([Toast, Notification])(
  'does not renew an unchanged JSX notice when a stream rerenders',
  (Component) => {
    vi.useFakeTimers()
    const closed = vi.fn()
    const tree = (n: number) => (
      <ThemeProvider>
        <output>{n}</output>
        <Component duration={750} message={<strong>保存成功</strong>} onClose={closed} />
      </ThemeProvider>
    )
    const view = render(tree(0))
    for (let n = 1; n <= 5; n++) {
      act(() => vi.advanceTimersByTime(130))
      view.rerender(tree(n))
    }
    act(() => vi.advanceTimersByTime(99))
    expect(closed).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(closed).toHaveBeenCalledOnce()
  },
)

it('renews a timer for changed rendered content and after keyboard focus leaves', () => {
  vi.useFakeTimers()
  const closed = vi.fn()
  const Copy = ({ text }: { text: string }) => <span>{text}</span>
  const tree = (text: string) => <Toast duration={750} message={<Copy text={text} />} onClose={closed} />
  const view = render(tree('正在保存'))
  act(() => vi.advanceTimersByTime(600))
  view.rerender(tree('已保存'))
  act(() => vi.advanceTimersByTime(749))
  expect(closed).not.toHaveBeenCalled()
  const dismiss = screen.getByRole('button', { name: '关闭' })
  fireEvent.focus(dismiss)
  act(() => vi.advanceTimersByTime(1000))
  fireEvent.blur(dismiss)
  act(() => vi.advanceTimersByTime(749))
  expect(closed).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(1))
  expect(closed).toHaveBeenCalledOnce()
})

it('releases the observer, viewport listeners and timers when the last notice leaves', () => {
  vi.useFakeTimers()
  const view = Object.assign(new EventTarget(), { width: 390, height: 620, offsetLeft: 0, offsetTop: 0 })
  const subscribe = vi.spyOn(view, 'addEventListener')
  const release = vi.spyOn(view, 'removeEventListener')
  const observe = vi.fn()
  const unobserve = vi.fn()
  const disconnect = vi.fn()
  vi.stubGlobal('visualViewport', view)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = observe
      unobserve = unobserve
      disconnect = disconnect
    },
  )
  const closed = vi.fn()
  const tree = (two: boolean) => (
    <>
      <Toast message="First" onClose={closed} />
      {two && <Notification message="Second" onClose={closed} />}
    </>
  )
  const root = render(tree(true))
  expect(observe).toHaveBeenCalledTimes(2)
  expect(subscribe.mock.calls.map(([type]) => type).sort()).toEqual(['resize', 'scroll'])
  root.rerender(tree(false))
  expect(unobserve).toHaveBeenCalledOnce()
  expect(disconnect).not.toHaveBeenCalled()
  expect(release).not.toHaveBeenCalled()
  root.unmount()
  expect(unobserve).toHaveBeenCalledTimes(2)
  expect(disconnect).toHaveBeenCalledOnce()
  expect(release.mock.calls).toEqual(subscribe.mock.calls)
  expect(vi.getTimerCount()).toBe(0)
  expect(closed).not.toHaveBeenCalled()
})
