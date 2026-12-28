import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DeskCompanion,
  ThemeProvider,
  notifyCompanion,
  type CompanionPixelPortrait,
  type CompanionPixelSkin,
} from '@loie-ui/react'

function tile(shade: number, width = 1, height = 1): CompanionPixelPortrait {
  return { width, height, pixels: new Uint8Array(width * height * 4).fill(shade) }
}
function source(): CompanionPixelSkin {
  return {
    kind: 'pixels',
    id: 'harbor-1',
    name: 'Harbor',
    chibi: tile(12),
    classic: tile(43, 1, 2),
    mechaChibi: tile(63),
    mecha: tile(89, 2, 2),
  }
}
const put = vi.fn()
const create = vi.fn((w: number, h: number) => ({
  width: w,
  height: h,
  data: new Uint8ClampedArray(w * h * 4),
}))
const image = () =>
  document.querySelector<HTMLCanvasElement>('.au-companion-pixels.au-companion-portrait')!
beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    putImageData: put,
    createImageData: create,
  } as unknown as CanvasRenderingContext2D)
})
afterEach(() => {
  cleanup()
  put.mockReset()
  create.mockClear()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const advance = () =>
  act(() => {
    vi.advanceTimersByTime(120)
  })
describe('Static RGBA view', () => {
  it('paints the classic portrait and the matching armor when variant is omitted', () => {
    const skin = source()
    const view = render(<DeskCompanion skin={skin} />)
    expect(view.getByRole('group').dataset.variant).toBe('classic')
    expect([image().width, image().height]).toEqual([1, 2])
    expect(put.mock.calls.at(-1)![0].data[0]).toBe(43)
    fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
    expect(put.mock.calls.at(-1)![0].data[0]).toBe(89)
  })
  it('uses a local ImageData copy only and never serializes the plane, reads extra fields or loads URLs', () => {
    const scope = document.createElement('form')
    const skin = source()
    const trap = vi.fn(() => {
      throw new Error('Unexpected custom behavior')
    })
    Object.defineProperty(skin.chibi.pixels, 'toJSON', { value: trap })
    for (const key of ['replies', 'armorReplies', 'motion', 'style', 'src', 'onClick'])
      Object.defineProperty(skin, key, { get: trap })
    const imageCtor = vi.fn()
    vi.stubGlobal('Image', imageCtor)
    const tree = (
      <ThemeProvider locale="en-US">
        <DeskCompanion variant="chibi" skin={skin} scope={scope} />
      </ThemeProvider>
    )
    const markup = renderToString(tree)
    expect(markup).not.toMatch(/<img|src=|<link|harbor-1|au-companion-atlas/)
    expect(create).not.toHaveBeenCalled()
    const view = render(tree)
    const current = image()
    expect([current.width, current.height]).toEqual([1, 1])
    expect(put).toHaveBeenCalledWith(
      { width: 1, height: 1, data: new Uint8ClampedArray([12, 12, 12, 12]) },
      0,
      0,
    )
    expect(put.mock.calls[0][0].data.buffer).not.toBe(skin.chibi.pixels.buffer)
    fireEvent.click(view.getByRole('button', { name: 'Say hello' }))
    advance()
    expect(view.getByText('Hello there!')).toBeTruthy()
    notifyCompanion(scope, 'saved')
    advance()
    expect(view.getByText('Saved!')).toBeTruthy()
    view.rerender(
      <ThemeProvider locale="en-US">
        <DeskCompanion variant="chibi" skin={{ ...skin, chibi: { ...skin.chibi } }} scope={scope} />
      </ThemeProvider>,
    )
    expect(image()).toBe(current)
    expect(put).toHaveBeenCalledTimes(1)
    expect(trap).not.toHaveBeenCalled()
    expect(imageCtor).not.toHaveBeenCalled()
    expect(view.container.querySelector('img, .au-companion-atlas')).toBeNull()
    view.unmount()
    expect([current.width, current.height]).toEqual([0, 0])
  })

  it('changes the selected plane and feedback identity without examining pixel contents', () => {
    const skin = source()
    const view = render(<DeskCompanion variant="chibi" skin={skin} />)
    fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
    expect(put.mock.calls.at(-1)![0].data[0]).toBe(63)
    view.rerender(<DeskCompanion skin={skin} variant="classic" />)
    expect(put.mock.calls.at(-1)![0].data[0]).toBe(89)
    fireEvent.click(view.getByRole('button', { name: '解除机甲' }))
    expect(put.mock.calls.at(-1)![0].data[0]).toBe(43)
    fireEvent.click(view.getByRole('button', { name: '打招呼' }))
    view.rerender(<DeskCompanion skin={{ ...skin, id: 'new-id' }} variant="classic" />)
    advance()
    expect(view.getByRole('group').dataset.reaction).toBeUndefined()
    const equip = view.getByRole('button', { name: '变身机甲' })
    equip.focus()
    view.rerender(<DeskCompanion skin={{ ...skin, mecha: undefined }} variant="classic" />)
    expect(document.activeElement).toBe(view.getByRole('button', { name: '打招呼' }))
    expect(view.queryByRole('button', { name: '变身机甲' })).toBeNull()
  })

  it('accepts exact bounds and offset views, rejects bad shapes, lengths, scalar types and URL impostors', () => {
    const data = tile(6, 1024, 1024)
    const skin = source()
    const view = render(<DeskCompanion variant="chibi" skin={{ ...skin, chibi: data }} />)
    expect(image().width).toBe(1024)
    const bytes = new Uint8Array([0, 0, 4, 3, 2, 1, 0, 0])
    view.rerender(
      <DeskCompanion
        variant="chibi"
        skin={{ ...skin, chibi: { width: 1, height: 1, pixels: bytes.subarray(2, 6) } }}
      />,
    )
    expect(Array.from(put.mock.calls.at(-1)![0].data)).toEqual([4, 3, 2, 1])
    const getter = vi.fn()
    const invalid = [
      tile(1, 0),
      tile(1, 1, 0),
      tile(1, 1025),
      tile(1, 1, 1025),
      { ...tile(1), width: 1.5 },
      { ...tile(1), height: NaN },
      { ...tile(1), height: Infinity },
      { ...tile(1), pixels: [1, 2, 3, 4] },
      { ...tile(1), pixels: new Uint8ClampedArray(4) },
      { ...tile(1), pixels: new Uint16Array(2) },
      { ...tile(1), pixels: new Uint8Array(3) },
      { ...tile(1), pixels: new Uint8Array(5) },
      Object.defineProperty(tile(1), 'pixels', { get: getter }),
      './pack/media/fake.png',
      'https://invalid.example/a.png',
      null,
    ]
    for (const chibi of invalid) {
      view.rerender(
        <DeskCompanion
          variant="chibi"
          skin={{ ...skin, chibi: chibi as CompanionPixelPortrait }}
          mecha
        />,
      )
      expect(view.container.querySelector('canvas,img,.au-ca')).toBeNull()
      expect(view.getByText('暂无立绘')).toBeTruthy()
      expect(view.queryByRole('button', { name: /机甲/ })).toBeNull()
    }
    expect(getter).not.toHaveBeenCalled()
    expect(put).toHaveBeenCalledTimes(2)
  })

  it('keeps a usable neutral fallback on a failed paint, releases hidden backing memory and retries', () => {
    const skin = source()
    put.mockImplementationOnce(() => {
      throw new Error('Paint failed')
    })
    const view = render(<DeskCompanion variant="chibi" skin={skin} />)
    expect(view.getByText('暂无立绘')).toBeTruthy()
    expect(image().width).toBe(0)
    view.rerender(<DeskCompanion variant="chibi" skin={{ ...skin, chibi: tile(42) }} />)
    expect(view.queryByText('暂无立绘')).toBeNull()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    expect(image().width).toBe(0)
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    expect(image().width).toBe(1)
    expect(put).toHaveBeenCalledTimes(3)
  })
})

describe('Minimize and reopen', () => {
  it.each(['inline', 'floating'] as const)(
    'moves keyboard focus, stops events and preserves %s state',
    (mode) => {
      const click = vi.fn()
      const submit = vi.fn()
      const skin = source()
      const view = render(
        <form onClick={click} onSubmit={submit}>
          <DeskCompanion mode={mode} skin={skin} defaultMecha />
        </form>,
      )
      fireEvent.click(view.getByRole('button', { name: '休眠' }))
      const group = view.getByRole('group')
      fireEvent.keyDown(view.getAllByRole('button', { name: '唤醒' })[0], { key: 'ArrowLeft' })
      const oldX = group.style.getPropertyValue('--au-pet-x')
      const current = image()
      const fold = view.getByRole('button', { name: '收起桌宠' })
      click.mockClear()
      fold.focus()
      fireEvent.click(fold)
      const expand = view.getByRole('button', { name: '展开桌宠' })
      expect(document.activeElement).toBe(expand)
      expect([current.width, current.height]).toEqual([0, 0])
      expect(view.getAllByRole('button')).toHaveLength(1)
      fireEvent.click(expand)
      expect(document.activeElement).toBe(group.querySelector('.au-companion-figure'))
      expect(group.style.getPropertyValue('--au-pet-x')).toBe(oldX)
      expect(group.dataset.mecha).toBe('true')
      expect(group.dataset.action).toBe('sleep')
      expect(click).not.toHaveBeenCalled()
      expect(submit).not.toHaveBeenCalled()
    },
  )
  it('supports a host opt-out and preserves a focused form field on a programmatic click', () => {
    const app = (enabled: boolean) => (
      <>
        <input />
        <DeskCompanion collapsible={enabled} defaultCollapsed />
      </>
    )
    const view = render(app(false))
    expect(view.queryByRole('button', { name: /收起|展开/ })).toBeNull()
    view.rerender(app(true))
    const input = view.getByRole('textbox')
    input.focus()
    fireEvent.click(view.getByRole('button', { name: '收起星点' }))
    expect(document.activeElement).toBe(input)
    view.rerender(app(false))
    expect(view.getByRole('button', { name: '打招呼' })).toBeTruthy()
    expect(view.queryByRole('button', { name: /收起|展开/ })).toBeNull()
  })
})
