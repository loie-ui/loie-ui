import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { Profiler } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  idleMotionNames,
  reactionMotionNames,
  routineMotionNames,
} from '../../packages/ui/src/companion/media'
import {
  DeskCompanion,
  notifyCompanion,
  type CompanionIndexedClip,
  type CompanionPixelSkin,
  type MotionName,
} from '@loie-ui/react'

// Small synthetic, deliberately unaligned views exercise RGBA order and alpha
// without importing any package, local media, image decoder or asset loader.
function stream(first = 12, width = 32, height = 32, frames = 2, fps = 10): CompanionIndexedClip {
  const palette = new Uint8Array(1028).subarray(3, 1027)
  palette.set([first, 100, 200, 255])
  palette.set([23, 45, 67, 0], 127 * 4)
  palette.set([28, 38, 48, 128], 255 * 4)
  const cells = width * height
  const indices = new Uint8Array(cells * frames + 1).subarray(1)
  indices[1] = 127
  indices[cells - 1] = 255
  indices[cells] = 255
  return { width, height, frames, fps, indices, palette }
}
function skin(
  track: Partial<Record<MotionName, CompanionIndexedClip>> = { idle: stream() },
): CompanionPixelSkin {
  const still = () => ({ width: 1, height: 1, pixels: new Uint8Array([1, 2, 3, 255]) })
  return {
    kind: 'pixels',
    name: 'Harbor',
    id: 'harbor-1',
    chibi: still(),
    classic: still(),
    mechaChibi: still(),
    motion: { chibi: track },
  }
}
const allocations: ImageData[] = []
const paints: { image: ImageData; first: number[]; last: number[] }[] = []
const atlas = () => document.querySelector<HTMLCanvasElement>('.au-companion-indexed')
const current = () => atlas()?.dataset.clip
const paint = () => paints.at(-1)!
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })
const external = vi.fn(() => {
  throw new Error('Unexpected host callback or network request')
})
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('Image', external)
  vi.stubGlobal('fetch', external)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    const animated = this.classList.contains('au-companion-indexed')
    return {
      createImageData(width: number, height: number) {
        const image = { width, height, data: new Uint8ClampedArray(width * height * 4) } as ImageData
        if (animated) allocations.push(image)
        return image
      },
      putImageData(image: ImageData) {
        if (animated)
          paints.push({
            image,
            first: Array.from(image.data.slice(0, 8)),
            last: Array.from(image.data.slice(-4)),
          })
      },
      drawImage: external,
    } as unknown as CanvasRenderingContext2D
  })
})
afterEach(() => {
  cleanup()
  advance(0)
  const queued = vi.getTimerCount()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  paints.length = 0
  allocations.length = 0
  expect(queued).toBe(0)
  expect(external).not.toHaveBeenCalled()
})

describe('Host-enabled indexed pixel clips', () => {
  it('requires approval and every indexed segment, then paints the ten parts on one surface', () => {
    const tracks = {
      idle: stream(7),
      hearing: stream(20),
      sidestep: stream(21),
      ...Object.fromEntries(routineMotionNames.map((name, i) => [name, stream(100 + i)])),
    }
    const good = skin(tracks)
    const partial = { ...skin({ ...tracks, routine09: undefined }), id: 'partial-set' }
    const host = Object.defineProperty({}, 'chibi', { get: external })
    const end = vi.fn()
    const tree = (requestId: number, source = good, motion = true, name = 'routine') => (
      <DeskCompanion
        skin={source}
        motion={motion}
        actionSet={host}
        action={{ name, requestId }}
        onActionEnd={end}
      />
    )
    const view = render(tree(1, good, false))
    expect(paints).toHaveLength(0)
    expect(end).toHaveBeenLastCalledWith({ name: 'routine', requestId: 1, status: 'unavailable' })
    view.rerender(tree(2, partial))
    expect(current()).toBe('idle')
    expect(end).toHaveBeenLastCalledWith({ name: 'routine', requestId: 2, status: 'unavailable' })
    view.rerender(tree(3))
    const buffers = allocations.length
    for (const [part, name] of routineMotionNames.entries()) {
      expect(current()).toBe(name)
      expect(allocations).toHaveLength(buffers)
      expect(paint().first[0]).toBe(100 + part)
      advance(200)
    }
    expect(current()).toBe('idle')
    expect(end).toHaveBeenLastCalledWith({ name: 'routine', requestId: 3, status: 'finished' })
    view.rerender(tree(4, good, true, 'hearing'))
    expect(paint().first[0]).toBe(20)
    advance(200)
    view.rerender(tree(5, good, true, 'sidestep'))
    expect(paint().first[0]).toBe(21)
    advance(200)
    expect(end).toHaveBeenCalledTimes(5)
  })
  it('plays every ambient slot from an approved pixel pack, including one-shot password previews', () => {
    const names = [...idleMotionNames, ...reactionMotionNames]
    const track = Object.fromEntries(names.map((name, i) => [name, stream(100 + i)]))
    const art = skin({ idle: stream(19), ...track })
    const host = Object.defineProperty({}, 'chibi', { get: external })
    const end = vi.fn()
    const view = render(<DeskCompanion skin={art} motion />)
    for (const [requestId, name] of names.entries()) {
      view.rerender(
        <DeskCompanion
          skin={art}
          motion
          actionSet={host}
          action={{ requestId, name }}
          onActionEnd={end}
        />,
      )
      expect(current()).toBe(name)
      expect(paint().first[0]).toBe(100 + requestId)
      advance(200)
      expect(end).toHaveBeenLastCalledWith({ requestId, name, status: 'finished' })
      expect(current()).toBe('idle')
    }
    expect(end).toHaveBeenCalledTimes(30)
    expect(allocations).toHaveLength(1)
  })

  it('keeps indexed rotation opt-in and quiet in armor, and gives the highest signal priority', () => {
    const scope = document.createElement('section')
    const art = skin({
      idle: stream(19),
      bird: stream(22),
      error: stream(44),
      info: stream(66),
      guard: stream(72),
    })
    const app = (enabled: boolean) => (
      <DeskCompanion
        skin={art}
        scope={scope}
        motion={enabled}
        idleRotation={{ minDelay: 3000, maxDelay: 3000 }}
      />
    )
    const view = render(app(false))
    advance(8000)
    expect(current()).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
    view.rerender(app(true))
    advance(3000)
    expect(current()).toBe('bird')
    notifyCompanion(scope, 'info')
    notifyCompanion(scope, 'error')
    advance(85)
    expect(current()).toBe('error')
    advance(250)
    fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
    advance(6500)
    expect(current()).toBe('guard')
    expect(vi.getTimerCount()).toBe(1)
    view.rerender(app(false))
    expect(vi.getTimerCount()).toBe(0)
  })
  it('plays only approved local indexed performances and never falls through to a host URL', () => {
    const local = skin({ idle: stream(15), dance: stream(75), typing: stream(98), guard: stream(110) })
    const end = vi.fn()
    const host = Object.defineProperty({}, 'chibi', { get: external })
    const node = (motion: boolean, requestId: number, name = 'dance') => (
      <DeskCompanion
        motion={motion}
        skin={local}
        actionSet={host}
        action={{ name, requestId }}
        onActionEnd={end}
      />
    )
    const view = render(node(false, 1))
    expect(end).toHaveBeenCalledWith({ name: 'dance', requestId: 1, status: 'unavailable' })
    expect(atlas()).toBeNull()
    view.rerender(node(true, 2))
    expect(current()).toBe('dance')
    expect(paint().first[0]).toBe(75)
    advance(200)
    expect(current()).toBe('idle')
    expect(end).toHaveBeenLastCalledWith({ name: 'dance', requestId: 2, status: 'finished' })
    view.rerender(node(true, 3, 'notHere'))
    expect(end).toHaveBeenLastCalledWith({ name: 'notHere', requestId: 3, status: 'unavailable' })
    expect(current()).toBe('idle')
    fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
    expect(current()).toBe('guard')
    view.rerender(node(true, 4))
    expect(end).toHaveBeenLastCalledWith({ name: 'dance', requestId: 4, status: 'unavailable' })
    expect(current()).toBe('guard')
  })
  it('is inert by default and never interprets paths, custom replies, getters or serialization hooks', () => {
    const idle = stream()
    for (const target of [idle, idle.palette, idle.indices])
      Object.defineProperty(target, 'toJSON', { value: external })
    for (const key of ['src', 'url', 'style']) Object.defineProperty(idle, key, { get: external })
    const art = skin({ idle })
    for (const key of ['replies', 'armorReplies', 'onClick', 'src'])
      Object.defineProperty(art, key, { get: external })
    Object.defineProperty(art.motion!.chibi!, 'hello', { get: external })
    expect(renderToString(<DeskCompanion skin={art} motion />)).not.toMatch(
      /<img|src=|<link|au-companion-indexed|harbor-1/,
    )
    const view = render(<DeskCompanion skin={art} />)
    expect(view.container.querySelector('.au-companion-pixels')).toBeTruthy()
    expect(atlas()).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
    view.rerender(<DeskCompanion skin={art} motion={'true' as unknown as boolean} />)
    expect(atlas()).toBeNull()
    view.rerender(<DeskCompanion skin={art} motion />)
    expect(current()).toBe('idle')
    fireEvent.click(view.getByRole('button', { name: '打招呼' }))
    advance(1)
    expect(view.getByText('见到你真好！')).toBeTruthy()
    expect(current()).toBe('idle')
    expect(view.container.querySelector('img')).toBeNull()
  })

  it('decodes each row and alpha at arbitrary indices and reuses a single frame without React updates', () => {
    const commit = vi.fn()
    const art = skin()
    const renderApp = () => (
      <Profiler id="pixels" onRender={commit}>
        <DeskCompanion skin={{ ...art }} motion />
      </Profiler>
    )
    const view = render(renderApp())
    const surface = atlas()!
    const count = commit.mock.calls.length
    expect(paint().first).toEqual([12, 100, 200, 255, 23, 45, 67, 0])
    expect(paint().last).toEqual([28, 38, 48, 128])
    advance(100)
    expect(paint().first).toEqual([28, 38, 48, 128, 12, 100, 200, 255])
    expect(paint().last).toEqual([12, 100, 200, 255])
    advance(9900)
    expect(paints).toHaveLength(101)
    expect(commit).toHaveBeenCalledTimes(count)
    view.rerender(renderApp())
    expect(atlas()).toBe(surface)
    expect(paints).toHaveLength(101)
    expect(allocations).toHaveLength(1)
    expect(paints.every((entry) => entry.image === allocations[0])).toBe(true)
    expect(vi.getTimerCount()).toBe(1)
    view.rerender(<DeskCompanion skin={art} motion={false} />)
    expect(atlas()).toBeNull()
    expect([surface.width, surface.height]).toEqual([0, 0])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('shares action priorities, reverse equipment, idle recovery, resting frame and peek controls', () => {
    const scope = document.createElement('form')
    const art = skin({
      idle: stream(),
      hello: stream(13),
      invalid: stream(14),
      equip: stream(15),
      guard: stream(16),
      sleep: stream(17),
      peek: stream(18),
    })
    const view = render(<DeskCompanion mode="floating" skin={art} motion scope={scope} />)
    notifyCompanion(scope, 'saved')
    advance(90)
    expect(current()).toBe('hello')
    expect(paint().first[0]).toBe(13)
    notifyCompanion(scope, 'invalid')
    advance(90)
    expect(current()).toBe('invalid')
    expect(paint().first[0]).toBe(14)
    advance(200)
    expect(current()).toBe('idle')
    fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
    expect(current()).toBe('equip')
    expect(paint().first[0]).toBe(15)
    advance(200)
    expect(current()).toBe('guard')
    expect(paint().first[0]).toBe(16)
    expect(view.queryByRole('button', { name: '贴边探头' })).toBeNull()
    fireEvent.click(view.getByRole('button', { name: '解除机甲' }))
    expect(current()).toBe('equip')
    expect(paint().first[0]).toBe(28)
    advance(100)
    expect(paint().first[0]).toBe(15)
    advance(100)
    expect(current()).toBe('idle')
    expect(allocations).toHaveLength(1)
    fireEvent.click(view.getByRole('button', { name: '休眠' }))
    expect(current()).toBe('sleep')
    expect(paint().first[0]).toBe(28)
    const n = paints.length
    advance(1000)
    expect(paints).toHaveLength(n)
    fireEvent.click(view.getAllByRole('button', { name: '唤醒' })[0])
    fireEvent.click(view.getByRole('button', { name: '贴边探头' }))
    expect(current()).toBe('peek')
    expect(paint().first[0]).toBe(18)
    fireEvent.click(view.getByRole('button', { name: '收起桌宠' }))
    expect(atlas()).toBeNull()
    fireEvent.click(view.getByRole('button', { name: '展开桌宠' }))
    expect(current()).toBe('idle')
  })

  it('uses new bytes only under a new immutable identity and switches proportions independently', () => {
    const art = skin()
    const view = render(<DeskCompanion skin={art} motion />)
    const first = atlas()!
    const next = { ...skin({ idle: stream(66) }), id: 'harbor-2' }
    view.rerender(<DeskCompanion skin={next} motion />)
    expect(atlas()).not.toBe(first)
    expect(first.width).toBe(0)
    expect(paint().first[0]).toBe(66)
    view.rerender(<DeskCompanion skin={next} variant="classic" motion />)
    expect(atlas()).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
    view.rerender(
      <DeskCompanion
        skin={{ ...next, id: 'harbor-3', motion: { classic: { idle: stream(77) } } }}
        variant="classic"
        motion
      />,
    )
    expect(paint().first[0]).toBe(77)
  })

  it('disables every animation timer when out of view, hidden or under reduced motion', () => {
    const listeners = new Set<() => void>()
    const query = {
      matches: true,
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    }
    const reduce = (value: boolean) =>
      act(() => {
        query.matches = value
        listeners.forEach((fn) => fn())
      })
    vi.stubGlobal('matchMedia', () => query)
    let visible!: (value: boolean) => void
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(fn: (entries: { isIntersecting: boolean }[]) => void) {
          visible = (value) => act(() => fn([{ isIntersecting: value }]))
        }
        observe() {}
        disconnect() {}
      },
    )
    render(<DeskCompanion skin={skin()} motion />)
    visible(true)
    expect(allocations).toHaveLength(0)
    reduce(false)
    expect(current()).toBe('idle')
    visible(false)
    expect(atlas()).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
    visible(true)
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    expect(vi.getTimerCount()).toBe(0)
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    expect(current()).toBe('idle')
    reduce(true)
    expect(vi.getTimerCount()).toBe(0)
    expect(atlas()).toBeNull()
    const n = paints.length
    advance(2000)
    expect(paints).toHaveLength(n)
  })

  it('rejects invalid lengths, type impostors, out-of-budget metadata and getter slots before playback', () => {
    const base = stream()
    const invalid = [
      { ...base, width: 31 },
      { ...base, height: 257 },
      { ...base, width: 32.5 },
      { ...base, height: Infinity },
      { ...base, frames: 1 },
      { ...base, frames: 65 },
      { ...base, frames: 2.5 },
      { ...base, fps: 5 },
      { ...base, fps: 25 },
      { ...base, fps: NaN },
      stream(1, 32, 32, 49, 6),
      { ...base, palette: new Uint8Array(1023) },
      { ...base, palette: new Uint8Array(1025) },
      { ...base, indices: new Uint8Array(2047) },
      { ...base, indices: new Uint8Array(2049) },
      { ...base, indices: new Uint8ClampedArray(2048) },
      { ...base, palette: new Uint16Array(1024) },
      Object.defineProperty(stream(), 'indices', { get: external }),
      { src: './ignored.png', frames: 2, fps: 10, columns: 2, rows: 1 },
    ]
    const view = render(<div />)
    for (const idle of invalid) {
      view.rerender(
        <DeskCompanion motion skin={skin({ idle: idle as CompanionIndexedClip, hello: base })} />,
      )
      expect(atlas()).toBeNull()
      expect(view.container.querySelector('.au-companion-pixels')).toBeTruthy()
    }
    expect(allocations).toHaveLength(0)
    view.rerender(<DeskCompanion motion skin={skin({ idle: stream(9, 256, 256, 64, 8) })} />)
    expect([atlas()!.width, atlas()!.height]).toEqual([256, 256])
    expect(allocations).toHaveLength(1)
    expect(allocations[0].data.length).toBe(256 * 256 * 4)
  })

  it('falls back and stops scheduling if the host detaches the active buffer', () => {
    const idle = stream()
    const view = render(<DeskCompanion skin={skin({ idle })} motion />)
    expect(current()).toBe('idle')
    structuredClone(idle.indices.buffer, { transfer: [idle.indices.buffer as ArrayBuffer] })
    advance(100)
    expect(current()).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
    expect(view.container.querySelector('.au-companion-pixels')).toBeTruthy()
  })
})
