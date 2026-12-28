import * as React from 'react'
import { afterEach, expect, vi, it } from 'vitest'
import { render, cleanup, fireEvent, act } from '@testing-library/react'
import {
  Modal,
  Drawer,
  Tooltip,
  Popconfirm,
  Popover,
  Toast,
  Notification,
  LoadingOverlay,
  Alert,
  Spin,
  Skeleton,
  Result,
} from '../../packages/ui/src/feedback'
import { ThemeProvider } from '../../packages/ui/src/provider'
import { Button } from '../../packages/ui/src/base'
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
it('renders the translated modal, supports abort and waits for a successful confirmation', async () => {
  let resolve!: (ok: boolean) => void
  const view = render(
    <ThemeProvider locale="en-US">
      <Modal
        title="Save?"
        trigger="Save"
        onOk={() =>
          new Promise<boolean>((r) => {
            resolve = r
          })
        }
      >
        Draft
      </Modal>
    </ThemeProvider>,
  )
  expect(view.queryByRole('dialog')).toBeNull()
  fireEvent.click(view.getByRole('button', { name: 'Save' }))
  const d = view.getByRole('dialog', { name: 'Save?' })
  expect(d.hasAttribute('open')).toBe(true)
  fireEvent.click(view.getByText('OK'))
  expect((view.getByText('Cancel') as HTMLButtonElement).disabled).toBe(true)
  await act(async () => resolve(false))
  expect(view.queryByRole('dialog')).toBeTruthy()
  fireEvent.click(view.getByText('OK'))
  await act(async () => resolve(true))
  expect(view.queryByRole('dialog')).toBeNull()
})
it('leaves a controlled drawer open until the app dismisses it', () => {
  const close = vi.fn()
  const view = render(
    <Drawer title="Route" open onClose={close}>
      Lake
    </Drawer>,
  )
  fireEvent.click(view.getByLabelText('关闭'))
  expect(close).toHaveBeenCalledTimes(1)
  expect(view.queryByRole('dialog')).toBeTruthy()
  view.rerender(
    <Drawer title="Route" open={false}>
      Lake
    </Drawer>,
  )
  expect(view.queryByRole('dialog')).toBeNull()
})
it('connects a hover hint to its trigger and closes it with Escape', () => {
  const view = render(
    <Tooltip title="Storage">
      <Button>Save</Button>
    </Tooltip>,
  )
  const btn = view.getByText('Save')
  fireEvent.focus(btn)
  expect(view.getByRole('tooltip').id).toBe(btn.getAttribute('aria-describedby'))
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(view.queryByRole('tooltip')).toBeNull()
})
it('dismisses only the inner confirmation and preserves the surrounding draft on Escape', () => {
  const view = render(
    <Popover
      title="Order"
      content={
        <>
          <input aria-label="Draft" />
          <Popconfirm title="Remove item?">Remove</Popconfirm>
        </>
      }
    >
      Edit
    </Popover>,
  )
  fireEvent.click(view.getByText('Edit'))
  const draft = view.getByLabelText('Draft') as HTMLInputElement
  fireEvent.change(draft, { target: { value: 'saved' } })
  fireEvent.click(view.getByText('Remove'))
  expect(view.getAllByRole('dialog')).toHaveLength(2)
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(view.getAllByRole('dialog')).toHaveLength(1)
  expect(document.activeElement).toBe(view.getByText('Remove'))
  expect(view.getByLabelText('Draft')).toBe(draft)
  expect(draft.value).toBe('saved')
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(view.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(view.getByText('Edit'))
})
it('restores focus after confirmation and dismisses an outside click', () => {
  const yes = vi.fn()
  const view = render(
    <>
      <Popconfirm title="Proceed?" onConfirm={yes}>
        Review
      </Popconfirm>
      <Popover content="Lake">More</Popover>
    </>,
  )
  const trigger = view.getByText('Review')
  fireEvent.click(trigger)
  fireEvent.click(view.getByText('确定'))
  expect(document.activeElement).toBe(trigger)
  expect(yes).toHaveBeenCalledTimes(1)
  fireEvent.click(view.getByText('More'))
  expect(view.getByText('Lake')).toBeTruthy()
  fireEvent.pointerDown(document.body)
  expect(view.queryByRole('dialog')).toBeNull()
})
it('lets a nested native modal handle Escape before the enclosing popover', () => {
  const view = render(
    <Popover title="Order" content={<Modal title="Remove item?" trigger="Remove" />}>
      Edit
    </Popover>,
  )
  fireEvent.click(view.getByText('Edit'))
  fireEvent.click(view.getByText('Remove'))
  const modal = view.getByRole('dialog', { name: 'Remove item?' })
  expect(fireEvent.keyDown(modal, { key: 'Escape' })).toBe(true)
  // jsdom does not implement the browser's default Escape action.
  fireEvent(modal, new Event('cancel', { cancelable: true }))
  expect(view.getAllByRole('dialog')).toEqual([view.getByRole('dialog', { name: 'Order' })])
})
it('pauses hover notices, effects cleanup clears timeouts', () => {
  vi.useFakeTimers()
  const close = vi.fn()
  const view = render(<Toast onClose={close} message="Done" duration={600} />)
  const message = view.getByText('Done')
  fireEvent.mouseEnter(message)
  act(() => vi.advanceTimersByTime(1200))
  expect(close).not.toHaveBeenCalled()
  fireEvent.mouseLeave(message)
  act(() => vi.advanceTimersByTime(600))
  expect(close).toHaveBeenCalledTimes(1)
  view.rerender(<Notification onClose={close} message="Later" duration={600} />)
  view.unmount()
  act(() => vi.advanceTimersByTime(1200))
  expect(close).toHaveBeenCalledTimes(1)
})
it('marks actions inert beneath the loading veil and exposes statuses', () => {
  const view = render(
    <>
      <LoadingOverlay>
        <button>OK</button>
      </LoadingOverlay>
      <Spin />
      <Skeleton />
      <Result title="Submitted" />
      <Alert type="error" message="Error" closable />
    </>,
  )
  expect(view.getByText('OK').closest('[inert]')).toBeTruthy()
  expect(view.getAllByRole('status')).toHaveLength(3)
  expect(view.getByRole('alert')).toBeTruthy()
  fireEvent.click(view.getByLabelText('关闭'))
  expect(view.queryByRole('alert')).toBeNull()
  view.rerender(
    <LoadingOverlay loading={false}>
      <button>OK</button>
    </LoadingOverlay>,
  )
  expect(view.getByText('OK').closest('[inert]')).toBeNull()
})
