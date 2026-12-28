import { StrictMode, useEffect } from 'react'
import { renderToString } from 'react-dom/server'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Input, Modal, ThemeProvider, useNotification, type NotificationApi } from '@loie-ui/react'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function Host({
  give,
  maxCount,
  dialog = false,
}: {
  give: (api: NotificationApi) => void
  maxCount?: number
  dialog?: boolean
}) {
  const notices = useNotification({ maxCount })
  useEffect(() => give(notices))
  return (
    <>
      <ThemeProvider locale="en-US" theme="tide" mode="dark">
        {notices.holder}
      </ThemeProvider>
      {dialog && (
        <ThemeProvider theme="amber">
          <Modal title="Editor" open>
            <Input aria-label="Draft" />
          </Modal>
        </ThemeProvider>
      )}
    </>
  )
}

function mount(maxCount?: number, dialog = false) {
  let current!: NotificationApi
  const give = vi.fn((api: NotificationApi) => {
    current = api
  })
  const tree = (n?: number) => (
    <StrictMode>
      <Host give={give} maxCount={n} dialog={dialog} />
    </StrictMode>
  )
  const view = render(tree(maxCount))
  return { api: current, give, resize: (n: number) => view.rerender(tree(n)), unmount: view.unmount }
}

it('exports a scoped hook with an empty server holder', () => {
  expect(typeof useNotification).toBe('function')
  const give = vi.fn()
  expect(renderToString(<Host give={give} />)).not.toMatch(/au-toast|au-notification/)
  expect(give).not.toHaveBeenCalled()
})

it('updates and replaces a key in its slot without rerendering the workspace', () => {
  const { api, give } = mount()
  const initial = give.mock.calls.length
  const old = vi.fn(),
    latest = vi.fn()
  act(() => {
    expect(
      api.open({ key: 'save', message: 'Saving', description: 'Draft', duration: 0, onClose: old }),
    ).toBe('save')
    api.open({ key: 'next', message: 'Next', duration: 0 })
    api.update('save', { message: 'Saved', type: 'success' })
    api.update('absent', { message: 'Never' })
  })
  const saved = screen.getByText('Saved').closest('.au-notification')!
  expect(screen.getByText('Draft')).toBeTruthy()
  expect(saved.querySelector('[data-status=success]')).toBeTruthy()
  expect(screen.queryByText('Never')).toBeNull()
  act(() => {
    api.open({
      key: 'save',
      kind: 'toast',
      message: 'Retry',
      type: 'error',
      duration: 0,
      onClose: latest,
    })
  })
  expect(screen.getByText('Retry').closest('.au-toast')).toBe(saved)
  expect(screen.getAllByRole('button', { name: 'Close' })[0].closest('.au-toast')).toBe(saved)
  expect(screen.queryByText('Draft')).toBeNull()
  expect(screen.getByRole('alert').textContent).toContain('Retry')
  expect(old).not.toHaveBeenCalled()
  act(() => {
    api.close('save')
    api.close('save')
    api.update('save', { message: 'Not revived' })
  })
  expect(screen.queryByText('Retry')).toBeNull()
  expect(screen.getByText('Next')).toBeTruthy()
  expect(latest).toHaveBeenCalledOnce()
  expect(give.mock.calls).toHaveLength(initial)
})

it('keeps generated keys separate and restarts only for a meaningful update', () => {
  vi.useFakeTimers()
  const { api } = mount()
  const closed = vi.fn()
  let key = ''
  act(() => {
    key = api.open({ message: <b>One</b>, duration: 800, onClose: closed })
    expect(api.open({ message: 'Two', duration: 0 })).not.toBe(key)
  })
  act(() => vi.advanceTimersByTime(600))
  act(() => api.update(key, { message: <b>One</b> }))
  act(() => vi.advanceTimersByTime(199))
  expect(screen.getByText('One')).toBeTruthy()
  act(() => vi.advanceTimersByTime(1))
  expect(screen.queryByText('One')).toBeNull()
  expect(closed).toHaveBeenCalledOnce()
  act(() => {
    api.open({ key, message: 'New', duration: 900, onClose: closed })
  })
  act(() => vi.advanceTimersByTime(600))
  act(() => api.update(key, { message: 'Done', duration: 500 }))
  act(() => vi.advanceTimersByTime(499))
  expect(screen.getByText('Done')).toBeTruthy()
  act(() => vi.advanceTimersByTime(1))
  expect(closed).toHaveBeenCalledTimes(2)
  expect(screen.getByText('Two')).toBeTruthy()
})

it('bounds visible and waiting entries and trims the oldest keys when the limit shrinks', () => {
  const { api, resize, give } = mount(Infinity)
  const closed = vi.fn()
  act(() => {
    for (let i = 0; i < 7; i++)
      api.open({ key: String(i), message: 'Row ' + i, duration: 0, onClose: () => closed(i) })
  })
  expect(closed.mock.calls).toEqual([[0], [1]])
  expect(screen.getAllByRole('status')).toHaveLength(5)
  act(() => api.update('2', { message: 'Revision' }))
  resize(3.8)
  expect(give.mock.calls.at(-1)?.[0]).toBe(api)
  expect(closed.mock.calls).toEqual([[0], [1], [2], [3]])
  expect(screen.queryByText('Revision')).toBeNull()
  resize(-1)
  expect(screen.getAllByRole('status')).toHaveLength(1)
  expect(screen.getByText('Row 6')).toBeTruthy()
  act(() => {
    api.closeAll()
    api.closeAll()
  })
  expect(closed.mock.calls).toEqual([[0], [1], [2], [3], [4], [5], [6]])
})

it('separates hooks, disposes silently and ignores late callbacks after unmount', () => {
  vi.useFakeTimers()
  const a = mount(),
    b = mount()
  const closeA = vi.fn(),
    closeB = vi.fn()
  act(() => {
    a.api.open({ key: 'same', message: 'First', onClose: closeA })
    b.api.open({ key: 'same', message: 'Second', onClose: closeB })
  })
  act(() => a.api.closeAll())
  expect(closeA).toHaveBeenCalledOnce()
  expect(screen.getByText('Second')).toBeTruthy()
  b.unmount()
  act(() => {
    b.api.update('same', { message: 'Late' })
    b.api.open({ message: 'Too late', onClose: closeB })
    b.api.closeAll()
    vi.advanceTimersByTime(10000)
  })
  expect(closeB).not.toHaveBeenCalled()
  expect(screen.queryByRole('status')).toBeNull()
  expect(vi.getTimerCount()).toBe(0)
})

it('waits for room before timing an updated key and keeps a replacement from onClose', () => {
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(430)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    right: 350,
  } as DOMRect)
  const { api } = mount(2)
  const replacement = vi.fn()
  act(() => {
    api.open({ key: 'first', message: 'First', duration: 0 })
    api.open({
      key: 'next',
      message: 'Waiting',
      duration: 400,
      onClose: () => {
        api.open({ key: 'next', message: 'Follow-up', duration: 0, onClose: replacement })
      },
    })
  })
  act(() => api.update('next', { message: 'Updated' }))
  act(() => vi.advanceTimersByTime(3000))
  expect(screen.getByText('Updated').closest('[data-waiting]')).toBeTruthy()
  act(() => api.close('first'))
  expect(screen.getByText('Updated').closest('[data-waiting]')).toBeNull()
  act(() => vi.advanceTimersByTime(399))
  expect(screen.getByText('Updated')).toBeTruthy()
  act(() => vi.advanceTimersByTime(1))
  expect(screen.getByText('Follow-up')).toBeTruthy()
  expect(replacement).not.toHaveBeenCalled()
  act(() => api.close('next'))
  expect(replacement).toHaveBeenCalledOnce()
})

it('leaves focus alone on open and lets Escape dismiss just the focused notice', async () => {
  vi.useFakeTimers()
  const { api } = mount(2, true)
  const draft = screen.getByRole('textbox', { name: 'Draft' })
  const closed = vi.fn()
  draft.focus()
  act(() => {
    api.open({ message: 'Saved', onClose: closed, duration: 600 })
  })
  const panel = screen.getByRole('dialog', { name: 'Editor' })
  const result = within(panel).getByText('Saved')
  expect(result.closest<HTMLElement>('.au-root')?.dataset).toMatchObject({ theme: 'tide', mode: 'dark' })
  expect(document.activeElement).toBe(draft)
  const button = within(panel).getByRole('button', { name: 'Close' })
  act(() => button.focus())
  act(() => vi.advanceTimersByTime(1200))
  expect(closed).not.toHaveBeenCalled()
  await act(async () => {
    fireEvent.keyDown(button, { key: 'Escape' })
  })
  expect(closed).toHaveBeenCalledOnce()
  expect(document.activeElement).toBe(draft)
  expect(screen.getByRole('dialog', { name: 'Editor' })).toBe(panel)
  expect(screen.queryByText('Saved')).toBeNull()
})

it('resumes expiry when an update removes the focused close button', () => {
  vi.useFakeTimers()
  const { api } = mount()
  const closed = vi.fn()
  act(() => {
    api.open({ key: 'job', message: 'Working', duration: 0, onClose: closed })
  })
  act(() => screen.getByRole('button', { name: 'Close' }).focus())
  act(() => api.update('job', { message: 'Finished', duration: 350, closable: false }))
  expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
  act(() => vi.advanceTimersByTime(350))
  expect(screen.queryByText('Finished')).toBeNull()
  expect(closed).toHaveBeenCalledOnce()
})
