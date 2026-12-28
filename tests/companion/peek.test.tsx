import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DeskCompanion, notifyCompanion, ThemeProvider, type CompanionSkin } from '@loie-ui/react'

const base = { columns: 2, rows: 1, frames: 2, fps: 10 }
const idle = { ...base, src: './idle.png' }
const peek = { ...base, src: './peek.png' }
const art: CompanionSkin = {
  chibi: './small.png',
  classic: './full.png',
  name: 'Harbor',
  mechaChibi: './suit.png',
  motion: { chibi: { idle, peek }, classic: { idle, peek } },
}
class Sheet {
  naturalWidth = 384
  naturalHeight = 256
  src = ''
  onload?: () => void
  onerror?: () => void
  constructor() {
    loads.push(this)
  }
  removeAttribute() {
    this.src = ''
  }
}
const loads: Sheet[] = []
const draw = vi.fn()
const last = () => loads.at(-1)!
const show = (name: string) => {
  expect(last().src).toBe('./' + name + '.png')
  act(() => last().onload!())
}
const advance = (time: number) =>
  act(() => {
    vi.advanceTimersByTime(time)
  })
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('Image', Sheet)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    clearRect: vi.fn(),
    drawImage: draw,
  } as unknown as CanvasRenderingContext2D)
})
afterEach(() => {
  cleanup()
  advance(0)
  const tasks = vi.getTimerCount()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  draw.mockReset()
  const live = loads.filter((it) => it.src)
  loads.length = 0
  expect(tasks).toBe(0)
  expect(live).toHaveLength(0)
})

describe('Opt-in corner peek', () => {
  it('requires a floating awake unarmored companion and a valid current track', () => {
    const view = render(<DeskCompanion variant="chibi" mode="inline" skin={art} />)
    const available = () => view.queryByRole('button', { name: '贴边探头' })
    expect(available()).toBeNull()
    view.rerender(<DeskCompanion variant="chibi" mode="floating" skin={art} motion={false} />)
    expect(available()).toBeNull()
    view.rerender(
      <DeskCompanion
        variant="chibi"
        mode="floating"
        skin={{ ...art, motion: { chibi: { idle, peek: { ...peek, frames: 7 } } } }}
      />,
    )
    expect(available()).toBeNull()
    view.rerender(<DeskCompanion variant="chibi" mode="floating" skin={art} />)
    expect(available()).toBeTruthy()
    fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
    expect(available()).toBeNull()
    fireEvent.click(view.getByRole('button', { name: '解除机甲' }))
    fireEvent.click(view.getByRole('button', { name: '休眠' }))
    expect(available()).toBeNull()
    expect(loads.some((item) => item.src === peek.src)).toBe(false)
  })

  it('loops only after explicit activation, suppresses form feedback and returns to the saved dock side and height', () => {
    const scope = document.createElement('form')
    const view = render(<DeskCompanion mode="floating" skin={art} scope={scope} />)
    show('idle')
    const group = view.getByRole('group')
    const figure = view.getByRole('button', { name: '打招呼' })
    fireEvent.keyDown(figure, { key: 'ArrowLeft' })
    fireEvent.keyDown(figure, { key: 'ArrowDown' })
    expect(group.style.getPropertyValue('--au-pet-x')).toBe('0px')
    expect(group.style.getPropertyValue('--au-pet-y')).toBe('40px')
    fireEvent.click(view.getByRole('button', { name: '贴边探头' }))
    show('peek')
    expect(group.dataset.peek).toBe('true')
    expect(group.querySelector('.au-companion-controls')).toBeNull()
    expect(document.activeElement).toBe(figure)
    expect(group.querySelector('canvas')!.dataset.clip).toBe('peek')
    draw.mockClear()
    notifyCompanion(scope, 'saved')
    advance(400)
    expect(draw.mock.calls.map((row) => row[1])).toEqual([192, 0, 192, 0])
    expect(group.dataset.reaction).toBeUndefined()
    fireEvent.keyDown(figure, { key: 'Escape' })
    expect(group.dataset.peek).toBeUndefined()
    show('idle')
    expect(group.style.getPropertyValue('--au-pet-x')).toBe('0px')
    expect(group.style.getPropertyValue('--au-pet-y')).toBe('40px')
    expect(document.activeElement).toBe(figure)
    fireEvent.keyDown(figure, { key: 'ArrowRight' })
    expect(group.style.getPropertyValue('--au-pet-x')).toBe('100vw')
    fireEvent.click(view.getByRole('button', { name: '贴边探头' }))
    show('peek')
    fireEvent.click(view.getByRole('button', { name: '恢复悬浮' }))
    show('idle')
    expect(group.dataset.peek).toBeUndefined()
    expect(group.dataset.reaction).toBeUndefined()
  })

  it('releases peek resources when minimized and never resumes a stale peek after reopening', () => {
    const view = render(
      <ThemeProvider locale="en-US">
        <DeskCompanion mode="floating" skin={art} />
      </ThemeProvider>,
    )
    show('idle')
    fireEvent.click(view.getByRole('button', { name: 'Peek over edge' }))
    show('peek')
    const active = last()
    const fold = view.getByRole('button', { name: 'Minimize companion' })
    fold.focus()
    fireEvent.click(fold)
    expect(view.container.querySelector('canvas')).toBeNull()
    expect(active.src).toBe('')
    expect(view.getAllByRole('button')).toHaveLength(1)
    fireEvent.click(view.getByRole('button', { name: 'Show companion' }))
    show('idle')
    expect(view.getByRole('group').dataset.peek).toBeUndefined()
  })

  it('hands focus back when a keyboard user loses the peek action', () => {
    const view = render(<DeskCompanion mode="floating" skin={art} />)
    const peek = view.getByRole('button', { name: '贴边探头' })
    const figure = view.getByRole('button', { name: '打招呼' })
    peek.focus()
    expect(document.activeElement).toBe(peek)
    view.rerender(<DeskCompanion mode="floating" skin={art} motion={false} />)
    expect(view.queryByRole('button', { name: '贴边探头' })).toBeNull()
    expect(document.activeElement).toBe(figure)
  })

  it('resets on role changes, opt-out, failed loads and hidden pages without drawing old requests', () => {
    const view = render(<DeskCompanion variant="chibi" mode="floating" skin={art} />)
    const group = view.getByRole('group')
    const enter = () => fireEvent.click(view.getByRole('button', { name: '贴边探头' }))
    show('idle')
    enter()
    const stale = last().onload!
    view.rerender(<DeskCompanion mode="floating" skin={art} variant="classic" />)
    stale()
    show('idle')
    expect(group.dataset.peek).toBeUndefined()
    enter()
    show('peek')
    view.rerender(<DeskCompanion mode="floating" skin={{ ...art, name: 'Other' }} variant="classic" />)
    expect(group.dataset.peek).toBeUndefined()
    show('idle')
    enter()
    view.rerender(<DeskCompanion mode="floating" skin={art} motion={false} />)
    expect(group.dataset.peek).toBeUndefined()
    expect(group.querySelector('canvas')).toBeNull()
    view.rerender(<DeskCompanion mode="floating" skin={art} />)
    show('idle')
    enter()
    act(() => last().onerror!())
    expect(group.dataset.peek).toBeUndefined()
    show('idle')
    enter()
    show('peek')
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    expect(last().src).toBe('')
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    show('idle')
    expect(group.dataset.peek).toBeUndefined()
  })
})
