import { StrictMode, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  Alert,
  Button,
  CopyButton,
  Empty,
  LoadingOverlay,
  Notification,
  PasswordInput,
  Progress,
  Result,
  Spin,
  Toast,
  Upload,
  UploadQueue,
  useNotification,
  type NotificationApi,
  type UploadQueueItem,
} from '@loie-ui/react'
import { registerCompanionScope } from '../../packages/ui/src/companion/events'

const delivered = vi.fn()
let scope: HTMLDivElement
let detach: () => void
const flush = () =>
  act(async () => {
    await Promise.resolve()
  })
const host = (content: ReactNode) => render(<StrictMode>{content}</StrictMode>, { container: scope })

beforeEach(() => {
  scope = document.createElement('div')
  document.body.appendChild(scope)
  detach = registerCompanionScope(scope, delivered)
})
afterEach(() => {
  cleanup()
  detach()
  scope.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  delivered.mockClear()
})

it('delivers only the current status at mount or a type change, never message content', async () => {
  const show = (level: 'warning' | 'error', message: string) => (
    <StrictMode>
      <Alert type={level} message={message} closable />
    </StrictMode>
  )
  const view = render(show('warning', 'Private text'), { container: scope })
  await flush()
  view.rerender(show('warning', 'More private text'))
  await flush()
  expect(delivered.mock.calls).toEqual([['warning']])
  view.rerender(show('error', 'Different text'))
  await flush()
  fireEvent.click(view.getByRole('button'))
  await flush()
  expect(delivered.mock.calls).toEqual([['warning'], ['error']])
})

it('drops a hidden or removed source and sends visible feedback only to its nearest scope', async () => {
  const inner = vi.fn()
  const view = host(
    <>
      <div hidden>
        <Alert type="warning" message="Hidden" />
      </div>
      <div data-area>
        <Spin />
      </div>
      <div aria-hidden="true">
        <Empty />
      </div>
    </>,
  )
  const end = registerCompanionScope(scope.querySelector('[data-area]')!, inner)
  try {
    await flush()
    expect(inner.mock.calls).toEqual([['loading']])
    expect(delivered).not.toHaveBeenCalled()
    view.rerender(<Alert type="success" message="Short-lived" />)
    view.unmount()
    await flush()
    expect(delivered).not.toHaveBeenCalled()
  } finally {
    end()
  }
})

it('emits loading and empty hints once without inferring success from a percentage', async () => {
  const view = render(<Button>Run</Button>, { container: scope })
  const next = async (value: ReactNode) => {
    view.rerender(value)
    await flush()
  }
  await next(<Button loading>Run</Button>)
  await next(<Button loading>Busy</Button>)
  await next(<Progress percent={100} />)
  await next(<Progress percent={100} status="success" />)
  await next(<Progress percent={95} status="error" />)
  await next(<Empty />)
  await next(<LoadingOverlay loading={false} />)
  await next(<LoadingOverlay />)
  await next(<Result title="Failed" status="error" />)
  expect(delivered.mock.calls).toEqual([
    ['loading'],
    ['success'],
    ['error'],
    ['empty'],
    ['loading'],
    ['error'],
  ])
})

it('reports a visible toast and a holder update, leaving closed or waiting notices quiet', async () => {
  let api: NotificationApi
  function Holder() {
    api = useNotification()
    return api.holder
  }
  const root = (open: boolean) => (
    <StrictMode>
      <Toast message="Status" duration={0} open={open} type="info" />
      <Notification open={false} type="warning" message="Unused" />
      <Holder />
    </StrictMode>
  )
  const view = render(root(false), { container: scope })
  await flush()
  expect(delivered).not.toHaveBeenCalled()
  view.rerender(root(true))
  await flush()
  await act(async () => {
    api.open({ key: 'id', message: 'x', duration: 0, type: 'success' })
  })
  await act(async () => {
    api.update('id', { message: 'y' })
  })
  await act(async () => {
    api.update('id', { type: 'error' })
  })
  await act(async () => {
    api.closeAll()
  })
  expect(delivered.mock.calls).toEqual([['info'], ['success'], ['error']])
})

it('emits copied only after a confirmed write and drops a late response from a detached source', async () => {
  let resolve!: () => void
  const writing = vi.fn(
    () =>
      new Promise<void>((ok) => {
        resolve = ok
      }),
  )
  vi.stubGlobal('navigator', { clipboard: { writeText: writing } })
  const copied = vi.fn()
  const view = host(<CopyButton text="sample" onCopy={copied} />)
  fireEvent.click(view.getByRole('button'))
  await flush()
  expect(delivered).not.toHaveBeenCalled()
  await act(async () => resolve())
  expect(delivered.mock.calls).toEqual([['copied']])
  expect(copied).toHaveBeenCalledTimes(1)
  writing.mockRejectedValueOnce(new Error('refused'))
  fireEvent.click(view.getByRole('button'))
  await flush()
  expect(delivered.mock.calls.at(-1)).toEqual(['error'])
  fireEvent.click(view.getByRole('button'))
  view.unmount()
  await act(async () => resolve())
  expect(delivered).toHaveBeenCalledTimes(2)
})

it('reports a rejection but never treats choosing a local file as an upload', async () => {
  const view = host(<Upload maxSize={3} />)
  const file = scope.querySelector('input[type=file]')!
  fireEvent.change(file, { target: { files: [new File(['a'], 'one.txt')] } })
  await flush()
  expect(delivered).not.toHaveBeenCalled()
  fireEvent.change(file, { target: { files: [new File(['1234'], 'private.txt')] } })
  await flush()
  expect(delivered.mock.calls).toEqual([['warning']])
  view.unmount()
})

it('uses only a matching pending attempt and prioritizes an error in the same upload batch', async () => {
  const item = (status: UploadQueueItem['status'], attempt = 1, id = 'x') => ({
    id,
    status,
    attempt,
    name: 'private.txt',
  })
  const view = render(<UploadQueue items={[item('success')]} />, { container: scope })
  const next = async (...items: UploadQueueItem[]) => {
    view.rerender(<UploadQueue items={items} />)
    await flush()
  }
  await next(item('uploading'))
  await next(item('success', 2))
  await next(item('queued', 3))
  await next(item('canceled', 3))
  expect(delivered).not.toHaveBeenCalled()
  await next(item('uploading', 4))
  await next(item('success', 4))
  await next(item('success', 4))
  await next(item('uploading', 5), item('queued', 1, 'y'))
  await next(item('success', 5), item('error', 1, 'y'))
  expect(delivered.mock.calls).toEqual([['upload'], ['error']])
})

it('marks the password field as sensitive even when a user reveals the text', async () => {
  const view = host(<PasswordInput aria-label="Private entry" />)
  const input = scope.querySelector('input')!
  expect(input.type).toBe('password')
  fireEvent.click(view.getByRole('button'))
  expect(input.type).toBe('text')
  expect(input.closest('[data-au-sensitive]')).not.toBeNull()
  await flush()
  expect(delivered).not.toHaveBeenCalled()
})
