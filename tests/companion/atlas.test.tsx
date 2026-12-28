import { readFileSync } from 'node:fs'
import { Profiler } from 'react'
import { renderToString } from 'react-dom/server'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routineMotionNames } from '../../packages/ui/src/companion/media'
import {
  DeskCompanion,
  ThemeProvider,
  notifyCompanion,
  type CompanionAtlas,
  type CompanionSkin,
  type CompanionTrack,
} from '@loie-ui/react'

function clip(name: string, patch: Partial<CompanionAtlas> = {}): CompanionAtlas {
  return { src: './pack/media/' + name + '.png', columns: 3, rows: 2, frames: 5, fps: 10, ...patch }
}
const tracks: CompanionTrack = {
  idle: clip('idle'),
  hello: clip('wave'),
  saved: clip('saved'),
  invalid: clip('invalid'),
  disabled: clip('disabled'),
  guard: clip('guard'),
  equip: clip('equip'),
  sleep: clip('sleep'),
}
const skin = (chibi: CompanionTrack = tracks): CompanionSkin => ({
  name: 'Paper boat',
  chibi: './pack/media/boat.png',
  mechaChibi: './pack/media/boat-armor.png',
  classic: './pack/media/classic.png',
  motion: { chibi },
  replies: { hello: 'Welcome!', invalid: 'Please check', saved: 'Saved!' },
  armorReplies: { hello: 'Ready!' },
})

// Control decoding independently of the timer clock. No artwork, network,
// browser canvas or real performance measurements are needed by this suite.
const requests: Sheet[] = []
class Sheet {
  constructor() {
    requests.push(this)
  }
  naturalWidth = 576
  naturalHeight = 512
  src = ''
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  decode = vi.fn(() => Promise.resolve())
  removeAttribute = vi.fn((key: string) => {
    if (key === 'src') this.src = ''
  })
}
const draw = vi.fn()
const last = () => requests.at(-1)!
const canvas = () => document.querySelector<HTMLCanvasElement>('.au-companion-atlas')!
const portrait = () => document.querySelector<HTMLImageElement>('.au-companion-portrait')!
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })
const coords = () => draw.mock.calls.at(-1)!.slice(1, 3)
async function load(name: string) {
  const request = last()
  expect(request.src).toBe(clip(name).src)
  await act(async () => {
    request.onload!()
  })
  return request
}
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('Image', Sheet)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: draw,
    clearRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D)
})
afterEach(() => {
  cleanup()
  const timers = vi.getTimerCount()
  const live = requests.filter((image) => image.src)
  requests.length = 0
  draw.mockReset()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  expect(timers).toBe(0)
  expect(live).toEqual([])
})

describe('Offline companion atlas', () => {
  it('plays shows solely from the selected trusted PNG skin and releases both sheets on armor change', async () => {
    const track = {
      ...tracks,
      hearing: clip('ear'),
      sidestep: clip('step'),
      ...Object.fromEntries(routineMotionNames.map((name) => [name, clip(name)])),
    }
    const foreign = vi.fn()
    const host = Object.defineProperty({}, 'chibi', { get: foreign })
    const end = vi.fn()
    const tree = (name: string, requestId: number) => (
      <DeskCompanion skin={skin(track)} actionSet={host} action={{ name, requestId }} onActionEnd={end} />
    )
    const view = render(tree('hearing', 1))
    await load('ear')
    expect(canvas().dataset.clip).toBe('hearing')
    advance(500)
    await load('idle')
    view.rerender(tree('sidestep', 2))
    await load('step')
    advance(500)
    view.rerender(tree('routine', 3))
    await load('routine01')
    for (const [part, name] of routineMotionNames.entries()) {
      expect(canvas().dataset.clip).toBe(name)
      if (routineMotionNames[part + 1]) await load(routineMotionNames[part + 1])
      advance(500)
    }
    expect(end.mock.calls.map(([result]) => [result.name, result.status])).toEqual([
      ['hearing', 'finished'],
      ['sidestep', 'finished'],
      ['routine', 'finished'],
    ])
    await load('idle')
    view.rerender(tree('routine', 4))
    await load('routine01')
    const next = last()
    fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
    expect(next.src).toBe('')
    expect(end).toHaveBeenLastCalledWith({ requestId: 4, name: 'routine', status: 'interrupted' })
    await load('equip')
    advance(500)
    await load('guard')
    expect(canvas().dataset.clip).toBe('guard')
    expect(foreign).not.toHaveBeenCalled()
  })
  it('keeps new local PNG slots independent from built-in and indexed resources', async () => {
    const scope = document.createElement('section')
    const art = skin({ idle: clip('idle'), fan: clip('fan'), download: clip('download') })
    const end = vi.fn()
    const tree = (requestId?: number) => (
      <DeskCompanion
        skin={art}
        scope={scope}
        idleRotation={{ minDelay: 3000, maxDelay: 3000 }}
        action={requestId ? { name: 'fan', requestId } : undefined}
        onActionEnd={end}
      />
    )
    const view = render(tree())
    await load('idle')
    advance(3000)
    await load('fan')
    expect(canvas().dataset.clip).toBe('fan')
    view.rerender(tree(1))
    advance(500)
    expect(end.mock.calls).toEqual([[{ name: 'fan', requestId: 1, status: 'finished' }]])
    notifyCompanion(scope, 'download')
    advance(85)
    await load('download')
    expect(canvas().dataset.clip).toBe('download')
    expect(end).toHaveBeenCalledTimes(1)
  })
  it('plays only the selected PNG skin’s own extensions, resumes in place and reacts to typing', async () => {
    const scope = document.createElement('form')
    const field = document.createElement('textarea')
    scope.append(field)
    const end = vi.fn()
    const foreign = vi.fn(() => ({ dance: clip('wrong') }))
    const actionSet = Object.defineProperty({}, 'chibi', { get: foreign })
    const action = { name: 'dance', requestId: 7 }
    const tree = (paused = false) => (
      <DeskCompanion
        scope={scope}
        actionSet={actionSet}
        action={{ ...action }}
        playbackPaused={paused}
        onActionEnd={end}
        skin={skin({ ...tracks, dance: clip('dance'), typing: clip('type') })}
      />
    )
    const view = render(tree())
    await load('dance')
    const surface = canvas()
    expect(surface.classList.contains('au-companion-performance')).toBe(true)
    expect(surface.classList.contains('au-companion-indexed')).toBe(false)
    advance(130)
    view.rerender(tree(true))
    const count = draw.mock.calls.length
    advance(5000)
    expect(draw).toHaveBeenCalledTimes(count)
    expect(end).not.toHaveBeenCalled()
    view.rerender(tree())
    advance(369)
    expect(end).not.toHaveBeenCalled()
    advance(1)
    expect(end.mock.calls).toEqual([[{ ...action, status: 'finished' }]])
    await load('idle')
    fireEvent.input(field)
    advance(85)
    await load('type')
    expect(canvas()).toBe(surface)
    expect(canvas().dataset.clip).toBe('typing')
    expect(foreign).not.toHaveBeenCalled()
  })

  it('keeps the PNG portrait after a bad extension fails and never borrows host or sibling actions', async () => {
    const end = vi.fn()
    const supplied = {
      ...skin({ dance: clip('broken') }),
      motion: {
        chibi: { dance: clip('broken') },
        classic: { heart: clip('other') },
      },
    }
    const tree = (name: string) => (
      <DeskCompanion
        skin={supplied}
        variant="chibi"
        actionSet={{ chibi: { heart: clip('host') } }}
        action={{ name, requestId: name }}
        onActionEnd={end}
      />
    )
    const view = render(tree('dance'))
    last().naturalWidth = 577
    await load('broken')
    expect(end).toHaveBeenCalledWith({ name: 'dance', requestId: 'dance', status: 'unavailable' })
    expect(canvas().dataset.clip).toBeUndefined()
    expect(portrait().getAttribute('src')).toBe(supplied.chibi)
    view.rerender(tree('heart'))
    expect(end).toHaveBeenLastCalledWith({ name: 'heart', requestId: 'heart', status: 'unavailable' })
    expect(requests).toHaveLength(1)
    expect(draw).not.toHaveBeenCalled()
  })

  it('rejects manual playback on legacy or malformed PNG tracks without losing their old behavior', async () => {
    const end = vi.fn()
    const trap = vi.fn(() => clip('should-not-load'))
    const invalid = Object.defineProperty(
      {
        ...tracks,
        typing: clip('bad', { src: './loie/typing.webp' }),
        dance: clip('bad', { src: 'https://invalid.example/dance.png' }),
        wave: clip('unknown'),
      },
      'heart',
      { get: trap },
    )
    const tree = (input: CompanionTrack, requestId: number) => (
      <DeskCompanion
        skin={skin(input)}
        actionSet={{ chibi: { hello: clip('host') } }}
        action={{ name: 'hello', requestId }}
        onActionEnd={end}
      />
    )
    const view = render(tree(tracks, 1))
    await load('idle')
    const original = canvas()
    view.rerender(tree(invalid, 2))
    expect(canvas()).toBe(original)
    expect(canvas().dataset.clip).toBe('idle')
    expect(end.mock.calls).toEqual(
      [1, 2].map((requestId) => [{ name: 'hello', requestId, status: 'unavailable' }]),
    )
    expect(trap).not.toHaveBeenCalled()
    fireEvent.click(view.getByRole('button', { name: '打招呼' }))
    advance(5)
    await load('wave')
    expect(canvas().dataset.clip).toBe('hello')
  })

  it('draws row-major cells at the declared fps, skipping blank cells and React updates', async () => {
    const frame = vi.spyOn(window, 'requestAnimationFrame')
    const commit = vi.fn()
    const app = () => (
      <Profiler id="sample" onRender={commit}>
        <ThemeProvider theme="clover">
          <ThemeProvider theme="glowpost">
            <DeskCompanion skin={skin({ ...tracks, idle: clip('idle') })} />
          </ThemeProvider>
        </ThemeProvider>
      </Profiler>
    )
    expect(renderToString(app())).not.toMatch(/<canvas|<img|rel="preload"/)
    const view = render(app())
    const original = portrait()
    const surface = canvas()
    expect(surface.dataset.clip).toBeUndefined()
    expect(requests).toHaveLength(1)
    const sheet = await load('idle')
    expect(surface.dataset.clip).toBe('idle')
    expect([surface.width, surface.height]).toEqual([192, 256])
    expect(draw).toHaveBeenLastCalledWith(sheet, 0, 0, 192, 256, 0, 0, 192, 256)
    const commits = commit.mock.calls.length
    advance(99)
    expect(draw).toHaveBeenCalledTimes(1)
    advance(401)
    expect(draw.mock.calls.map((call) => call.slice(1, 3))).toEqual([
      [0, 0],
      [192, 0],
      [384, 0],
      [0, 256],
      [192, 256],
      [0, 0],
    ])
    expect(commit).toHaveBeenCalledTimes(commits)
    expect(frame).not.toHaveBeenCalled()
    advance(100)
    view.rerender(app())
    expect(canvas()).toBe(surface)
    expect(portrait()).toBe(original)
    expect(coords()).toEqual([192, 0])
    expect(requests).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(1)
  })

  it('keeps the previous frame during decode and overlays the still without changing hit targets', async () => {
    const style = document.createElement('style')
    style.textContent = readFileSync('packages/ui/src/companion/companion.css', 'utf8')
    document.head.append(style)
    try {
      const view = render(<DeskCompanion skin={skin()} />)
      const original = portrait()
      expect(getComputedStyle(canvas()).opacity).toBe('0')
      await load('idle')
      expect(getComputedStyle(canvas()).objectFit).toBe('contain')
      expect(getComputedStyle(canvas()).objectPosition).toBe('center bottom')
      expect(getComputedStyle(canvas()).pointerEvents).toBe('none')
      expect(getComputedStyle(original).opacity).toBe('0')
      fireEvent.click(view.getByRole('button', { name: '打招呼' }))
      advance(10)
      expect(canvas().dataset.clip).toBe('idle')
      expect(view.getByText('Welcome!')).toBeTruthy()
      await load('wave')
      expect(canvas().dataset.clip).toBe('hello')
      expect(portrait()).toBe(original)
      advance(500)
      expect(canvas().dataset.clip).toBe('idle')
      expect(requests).toHaveLength(2)
    } finally {
      style.remove()
    }
  })

  it('interrupts a lower-priority clip, ignores late decodes and caps the cached sheets', async () => {
    const scope = document.createElement('form')
    const view = render(<DeskCompanion skin={skin()} scope={scope} />)
    const idle = await load('idle')
    fireEvent.click(view.getByRole('button', { name: '打招呼' }))
    advance(5)
    const wave = await load('wave')
    notifyCompanion(scope, 'saved')
    advance(90)
    expect(idle.src).toBe('')
    const saved = last()
    expect(saved.src).toBe(clip('saved').src)
    let finish!: () => void
    saved.decode.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    saved.onload!()
    notifyCompanion(scope, 'invalid')
    advance(90)
    expect(saved.src).toBe('')
    await load('invalid')
    await act(async () => {
      finish()
    })
    expect(canvas().dataset.clip).toBe('invalid')
    expect(view.getByText('Please check')).toBeTruthy()
    advance(510)
    expect(wave.src).toBe('')
    await load('idle')
    notifyCompanion(scope, 'disabled')
    advance(90)
    await load('disabled')
    expect(canvas().dataset.clip).toBe('disabled')
    expect(requests.filter((image) => image.src)).toHaveLength(2)
  })

  it('uses waving for missing saved, text for missing errors and drops an expired pending wave', async () => {
    const scope = document.createElement('form')
    const view = render(
      <DeskCompanion scope={scope} skin={skin({ idle: tracks.idle, hello: tracks.hello })} />,
    )
    await load('idle')
    notifyCompanion(scope, 'saved')
    advance(90)
    expect(view.getByText('Saved!')).toBeTruthy()
    const wave = last()
    advance(1900)
    expect(wave.src).toBe('')
    expect(canvas().dataset.clip).toBe('idle')
    advance(300)
    notifyCompanion(scope, 'saved')
    advance(90)
    await load('wave')
    expect(canvas().dataset.clip).toBe('hello')
    notifyCompanion(scope, 'invalid')
    advance(90)
    expect(canvas().dataset.clip).toBe('idle')
    expect(view.getByText('Please check')).toBeTruthy()
    expect(requests).toHaveLength(3)
  })

  it.each([false, true])(
    'starts equipped in guard, reverses from the current cell and never plays regular greetings in armor (extended=%s)',
    async (extended) => {
      const view = render(
        <DeskCompanion
          skin={skin(extended ? { ...tracks, dance: clip('dance') } : tracks)}
          defaultMecha
        />,
      )
      const surface = canvas()
      await load('guard')
      fireEvent.click(view.getByRole('button', { name: '打招呼' }))
      advance(5)
      expect(view.getByText('Ready!')).toBeTruthy()
      expect(requests).toHaveLength(1)
      fireEvent.click(view.getByRole('button', { name: '解除机甲' }))
      await load('equip')
      expect(canvas()).toBe(surface)
      expect(surface.dataset.clip).toBe('equip')
      expect(coords()).toEqual([192, 256])
      advance(100)
      expect(coords()).toEqual([0, 256])
      fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
      expect(coords()).toEqual([0, 256])
      advance(100)
      expect(coords()).toEqual([192, 256])
      advance(100)
      expect(surface.dataset.clip).toBe('guard')
      fireEvent.click(view.getByRole('button', { name: '解除机甲' }))
      advance(500)
      await load('idle')
      expect(surface.dataset.clip).toBe('idle')
      fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
      expect(surface.dataset.clip).toBe('equip')
      expect(coords()).toEqual([0, 0])
      advance(500)
      await load('guard')
      expect(surface.dataset.clip).toBe('guard')
    },
  )

  it('cancels a rapid A/B/A switch without drawing a late outfit or playing equip on mount', async () => {
    const view = render(<DeskCompanion skin={skin()} />)
    await load('idle')
    fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
    const late = last()
    const deliver = late.onload!
    fireEvent.click(view.getByRole('button', { name: '解除机甲' }))
    deliver()
    expect(late.decode).not.toHaveBeenCalled()
    expect(late.src).toBe('')
    expect(canvas().dataset.clip).toBe('idle')
    expect(requests).toHaveLength(2)
  })

  it('does not reverse unloaded armor if both toggles precede the first idle frame', async () => {
    const view = render(<DeskCompanion skin={skin()} />)
    const initial = last()
    fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
    const equip = last()
    expect(equip.src).toBe(clip('equip').src)
    fireEvent.click(view.getByRole('button', { name: '解除机甲' }))
    expect(initial.src).toBe('')
    expect(equip.src).toBe('')
    await load('idle')
    expect(canvas().dataset.clip).toBe('idle')
    expect(coords()).toEqual([0, 0])
  })

  it('holds only the final sleep frame, releases sheets and wakes without stale notices', async () => {
    const scope = document.createElement('form')
    const view = render(<DeskCompanion scope={scope} skin={skin()} />)
    await load('idle')
    notifyCompanion(scope, 'saved')
    fireEvent.click(view.getByRole('button', { name: '休眠' }))
    const closed = await load('sleep')
    expect(closed.src).toBe('')
    expect(canvas().dataset.clip).toBe('sleep')
    expect(coords()).toEqual([192, 256])
    expect(vi.getTimerCount()).toBe(0)
    advance(5000)
    expect(draw).toHaveBeenCalledTimes(2)
    fireEvent.click(view.getAllByRole('button', { name: '唤醒' })[0])
    await load('idle')
    expect(canvas().dataset.clip).toBe('idle')
  })
})

describe('Atlas lifecycle and budgets', () => {
  it('never decodes hidden or collapsed sheets and resumes only the current idle state', async () => {
    let intersect!: (value: boolean) => void
    const disconnect = vi.fn()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(notify: (entries: { isIntersecting: boolean }[]) => void) {
          intersect = (value) => act(() => notify([{ isIntersecting: value }]))
        }
        observe() {}
        disconnect = disconnect
      },
    )
    const view = render(<DeskCompanion skin={skin()} />)
    expect(requests).toHaveLength(0)
    intersect(true)
    const first = await load('idle')
    intersect(false)
    expect(first.src).toBe('')
    expect(canvas()).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
    intersect(true)
    await load('idle')
    fireEvent.click(view.getByRole('button', { name: '打招呼' }))
    advance(10)
    const late = last()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    expect(late.src).toBe('')
    expect(canvas()).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    await load('idle')
    fireEvent.click(view.getByRole('button', { name: '收起桌宠' }))
    expect(canvas()).toBeNull()
    expect(portrait()).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
    fireEvent.click(view.getByRole('button', { name: '展开桌宠' }))
    await load('idle')
    view.unmount()
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('respects opt-out and reduced motion, keeping text feedback without replaying old events', async () => {
    const subscribers = new Set<() => void>()
    const query = {
      matches: true,
      addEventListener: (_: string, cb: () => void) => subscribers.add(cb),
      removeEventListener: (_: string, cb: () => void) => subscribers.delete(cb),
    }
    const reduce = (value: boolean) =>
      act(() => {
        query.matches = value
        subscribers.forEach((notify) => notify())
      })
    vi.stubGlobal('matchMedia', () => query)
    const view = render(<DeskCompanion skin={skin()} />)
    expect(requests).toHaveLength(0)
    expect(portrait()).toBeTruthy()
    reduce(false)
    const first = await load('idle')
    reduce(true)
    expect(first.src).toBe('')
    expect(vi.getTimerCount()).toBe(0)
    fireEvent.click(view.getByRole('button', { name: '打招呼' }))
    advance(10)
    expect(view.getByText('Welcome!')).toBeTruthy()
    expect(canvas()).toBeNull()
    reduce(false)
    await load('idle')
    view.rerender(<DeskCompanion skin={skin()} motion={false} />)
    expect(canvas()).toBeNull()
    expect(portrait()).toBeTruthy()
    view.rerender(<DeskCompanion skin={skin()} variant="classic" />)
    expect(portrait().getAttribute('src')).toBe(skin().classic)
    expect(requests).toHaveLength(2)
    view.unmount()
    expect(subscribers.size).toBe(0)
  })

  it('releases a delayed decode on unmount even when its promise settles afterwards', async () => {
    const view = render(<DeskCompanion skin={skin()} />)
    const request = last()
    let finish!: () => void
    request.decode.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    request.onload!()
    view.unmount()
    await act(async () => {
      finish()
    })
    expect(draw).not.toHaveBeenCalled()
    expect(request.src).toBe('')
  })

  it('rejects bad metadata before allocating a canvas or requesting any sheet', () => {
    const view = render(<div />)
    const cases: Partial<CompanionAtlas>[] = [
      { src: 'https://invalid.example/idle.png' },
      { src: './a/../idle.png' },
      { src: './a.png#clip' },
      { src: './a.png\n' },
      { src: './hidden.svg' },
      { src: './%2E/a.png' },
      { columns: 0 },
      { columns: 11 },
      { rows: 0 },
      { rows: 11 },
      { rows: 1.5 },
      { frames: 1 },
      { frames: 7 },
      { frames: 3 },
      { frames: 3.5 },
      { frames: 65, columns: 10, rows: 7 },
      { fps: 5 },
      { fps: 25 },
      { fps: 7.5 },
      { fps: Infinity },
      { frames: NaN },
      { frames: 49, fps: 6, columns: 10, rows: 5 },
    ]
    for (const invalid of cases) {
      view.rerender(<DeskCompanion variant="chibi" skin={skin({ idle: clip('idle', invalid) })} />)
      expect(canvas()).toBeNull()
      expect(portrait().getAttribute('src')).toBe(skin().chibi)
    }
    expect(requests).toHaveLength(0)
  })

  it('rejects a cross-origin base for both the sheet and the still', () => {
    const base = document.createElement('base')
    base.href = 'https://invalid.example/'
    document.head.append(base)
    try {
      const view = render(<DeskCompanion skin={skin()} />)
      expect(view.getByText('暂无立绘')).toBeTruthy()
      expect(requests).toHaveLength(0)
      expect(canvas().dataset.clip).toBeUndefined()
    } finally {
      base.remove()
    }
  })

  it('checks actual dimensions before decode, including exact upper limits and uneven cells', async () => {
    const view = render(<div />)
    const samples = [
      // width, height, columns, rows, frames
      [4096, 2048, 8, 4, 32],
      [320, 160, 10, 5, 48],
      [640, 560, 10, 7, 64],
    ]
    for (const [width, height, columns, rows, frames] of samples) {
      const idle = clip('allowed', { columns, rows, frames, fps: frames === 48 ? 6 : 8 })
      view.rerender(<DeskCompanion skin={skin({ idle })} />)
      last().naturalWidth = width
      last().naturalHeight = height
      await load('allowed')
      expect([canvas().width, canvas().height]).toEqual([width / columns, height / rows])
    }
    const bad = [
      [577, 512, 3, 2],
      [576, 511, 3, 2],
      [93, 64, 3, 2],
      [1539, 64, 3, 2],
      [4320, 96, 9, 3],
      [96, 4320, 3, 9],
      [3072, 3072, 6, 6],
    ]
    for (const [width, height, columns, rows] of bad) {
      const idle = clip('bad-' + width + '-' + height, { columns, rows, frames: columns * rows })
      view.rerender(<DeskCompanion skin={skin({ idle })} />)
      last().naturalWidth = width
      last().naturalHeight = height
      last().onload!()
      expect(last().decode).not.toHaveBeenCalled()
      expect([canvas().width, canvas().height]).toEqual([0, 0])
      expect(canvas().dataset.clip).toBeUndefined()
      expect(portrait()).toBeTruthy()
      expect(vi.getTimerCount()).toBe(0)
    }
  })

  it('returns to the still on request timeout, error, rejected decode or failed drawing', async () => {
    const view = render(<div />)
    for (const mode of ['timeout', 'error', 'decode', 'paint']) {
      view.rerender(<DeskCompanion skin={skin({ idle: clip(mode) })} />)
      if (mode === 'timeout') advance(15000)
      else if (mode === 'error') last().onerror!()
      else {
        if (mode === 'decode') last().decode.mockRejectedValueOnce(new Error('Image unavailable'))
        if (mode === 'paint')
          draw.mockImplementationOnce(() => {
            throw new Error('Canvas unavailable')
          })
        await load(mode)
      }
      expect(canvas().dataset.clip).toBeUndefined()
      expect(last().src).toBe('')
      expect(portrait().getAttribute('src')).toBe(skin().chibi)
      expect(vi.getTimerCount()).toBe(0)
    }
  })
})

describe('Host artwork with a matching pack as backup', () => {
  function overlay(extra: CompanionTrack = {}) {
    const still = (v: number) => ({ width: 1, height: 1, pixels: new Uint8Array([v, 1, 2, 255]) })
    const pixels = (v: number) => {
      const palette = new Uint8Array(1024)
      palette.set([v, 4, 5, 255])
      return { width: 32, height: 32, frames: 2, fps: 10, palette, indices: new Uint8Array(2048) }
    }
    const rgba = vi.fn()
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue({
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (data: ImageData) => rgba(data.data[0]),
      clearRect: vi.fn(),
      drawImage: draw,
    } as unknown as CanvasRenderingContext2D)
    const fallback = {
      kind: 'pixels' as const,
      id: 'boat-1',
      name: 'Paper boat',
      chibi: still(6),
      classic: still(7),
      mechaChibi: still(8),
      motion: {
        chibi: {
          idle: pixels(101),
          hello: pixels(102),
          password: pixels(103),
          nod: pixels(104),
          ...Object.fromEntries(routineMotionNames.map((name, i) => [name, pixels(150 + i)])),
        },
      },
    }
    const mixed = { ...skin({ ...tracks, password: clip('cover'), ...extra }), pixelFallback: fallback }
    return { mixed, rgba }
  }

  it('does not animate before consent or after revocation, even with a late image failure', () => {
    const { mixed, rgba } = overlay()
    const view = render(<DeskCompanion variant="chibi" skin={mixed} />)
    expect(requests).toHaveLength(0)
    expect(canvas()).toBeNull()
    view.rerender(<DeskCompanion variant="chibi" skin={mixed} motion />)
    const stale = last().onerror!
    view.rerender(<DeskCompanion variant="chibi" skin={mixed} motion={false} />)
    act(() => stale())
    expect(canvas()).toBeNull()
    expect(rgba).not.toHaveBeenCalled()
  })

  it.each(['network', 'shape', 'timeout'])(
    'recovers a failed idle from the same pixels (%s), once',
    async (reason) => {
      const { mixed, rgba } = overlay()
      const view = render(<DeskCompanion variant="chibi" skin={mixed} motion />)
      if (reason === 'shape') {
        last().naturalWidth = 0
        act(() => last().onload!())
      } else if (reason === 'timeout') advance(15001)
      else act(() => last().onerror!())
      expect(canvas().dataset.clip).toBe('idle')
      expect(canvas().width).toBe(32)
      expect(rgba).toHaveBeenLastCalledWith(101)
      fireEvent.click(view.getByRole('button', { name: '打招呼' }))
      advance(5)
      await load('wave')
      expect(canvas().width).toBe(192)
      advance(580)
      expect(canvas().dataset.clip).toBe('idle')
      expect(rgba).toHaveBeenLastCalledWith(101)
      expect(requests).toHaveLength(2)
    },
  )

  it('covers sensitive fields with the indexed clip when only the HD cover is missing', async () => {
    const { mixed, rgba } = overlay()
    const scope = document.createElement('form')
    const secret = document.createElement('input')
    secret.type = 'password'
    scope.append(secret)
    document.body.append(scope)
    try {
      render(<DeskCompanion variant="chibi" skin={mixed} motion scope={scope} />)
      await load('idle')
      act(() => secret.focus())
      expect(last().src).toBe(clip('cover').src)
      act(() => last().onerror!())
      advance(1500)
      expect(canvas().dataset.clip).toBe('password')
      expect(rgba).toHaveBeenLastCalledWith(103)
      act(() => secret.blur())
      advance(0)
      expect(canvas().dataset.clip).toBe('idle')
      expect(requests).toHaveLength(2)
    } finally {
      scope.remove()
    }
  })

  it('keeps the armor portrait during sleep when its local PNG is missing', () => {
    const { mixed, rgba } = overlay()
    const view = render(<DeskCompanion variant="chibi" skin={mixed} motion defaultMecha />)
    fireEvent.error(portrait())
    fireEvent.click(view.getByRole('button', { name: '休眠' }))
    expect(view.container.querySelector('.au-companion-fallback')).toBeNull()
    expect(view.container.querySelector('canvas.au-companion-portrait')?.getAttribute('width')).toBe('1')
    expect(rgba).toHaveBeenCalledWith(8)
  })

  it('continues a routine through an unavailable next sheet and reports a single completion', async () => {
    const { mixed, rgba } = overlay({ routine01: clip('one'), routine02: clip('two') })
    const end = vi.fn()
    render(
      <DeskCompanion
        variant="chibi"
        skin={mixed}
        motion
        action={{ name: 'routine', requestId: 1 }}
        onActionEnd={end}
      />,
    )
    await load('one')
    expect(last().src).toBe(clip('two').src)
    advance(600)
    act(() => last().onerror!())
    expect(canvas().dataset.clip).toBe('routine02')
    expect(rgba).toHaveBeenCalledWith(151)
    advance(1880)
    expect(end).toHaveBeenCalledExactlyOnceWith({ name: 'routine', requestId: 1, status: 'finished' })
    expect(last().src).toBe(clip('idle').src)
  })
})
