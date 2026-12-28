import { Profiler, StrictMode } from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  idleMotionNames,
  reactionMotionNames,
  routineMotionNames,
} from '../../packages/ui/src/companion/media'
import { notifyCompanionFrom } from '../../packages/ui/src/companion/events'
import { idleInterval } from '../../packages/ui/src/companion/rotation'
import {
  DeskCompanion,
  notifyCompanion,
  type CompanionAction,
  type CompanionActionResult,
  type CompanionActionSet,
  type CompanionAtlas,
  type DeskCompanionProps,
} from '@loie-ui/react'

function sheet(name: string, extra: Partial<CompanionAtlas> = {}): CompanionAtlas {
  return { src: './loie/' + name + '.webp', columns: 2, rows: 2, frames: 4, fps: 10, ...extra }
}
const actions: CompanionActionSet = {
  chibi: {
    idle: sheet('idle'),
    dance: sheet('dance'),
    hello: sheet('hello'),
    typing: sheet('typing'),
    saved: sheet('saved'),
    sleep: sheet('sleep'),
    peek: sheet('peek'),
  },
  classic: { idle: sheet('classic'), dance: sheet('dance-c', { src: './loie/dance-c.png' }) },
}
const ask = (requestId: number | string, name = 'dance'): CompanionAction => ({ name, requestId })
const images: FakeSheet[] = []
class FakeSheet {
  src = ''
  naturalWidth = 384
  naturalHeight = 512
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  decode = vi.fn(() => Promise.resolve())
  constructor() {
    images.push(this)
  }
  removeAttribute(key: string) {
    if (key === 'src') this.src = ''
  }
}
const latest = () => images.at(-1)!
const surface = () => document.querySelector<HTMLCanvasElement>('.au-companion-performance')
const draw = vi.fn()
const end = vi.fn<(result: CompanionActionResult) => void>()
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })
async function load(name: string) {
  const item = latest()
  expect(item?.src).toBe('./loie/' + name)
  await act(async () => {
    item.onload!()
  })
}
function demo(props: DeskCompanionProps = {}) {
  // This timing fixture uses the Q-specific sheets and pose artwork.
  return <DeskCompanion variant="chibi" actionSet={actions} onActionEnd={end} {...props} />
}
const fast = { minDelay: 3000, maxDelay: 3000 }
const routine = Object.fromEntries(
  routineMotionNames.map((name) => [name, sheet(name, { columns: 8, rows: 4, frames: 30, fps: 10 })]),
)
const show = (id: number, props: DeskCompanionProps = {}) =>
  demo({ actionSet: { chibi: { ...routine } }, action: ask(id, 'routine'), ...props })
const allActions: CompanionActionSet = {
  chibi: Object.fromEntries(
    ['idle', ...idleMotionNames, ...reactionMotionNames].map((name) => [name, sheet(name)]),
  ),
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('Image', FakeSheet)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: draw,
    clearRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D)
})
afterEach(() => {
  cleanup()
  const active = images.filter((item) => item.src)
  const timers = vi.getTimerCount()
  images.length = 0
  end.mockReset()
  draw.mockReset()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  expect(active).toEqual([])
  expect(timers).toBe(0)
})

it('plays the ten segments for 30 seconds with one callback and at most two live sheets', async () => {
  const view = render(show(1))
  expect(images).toHaveLength(1)
  await load('routine01.webp')
  for (const [index, name] of routineMotionNames.entries()) {
    expect(surface()?.dataset.clip).toBe(name)
    expect(images).toHaveLength(Math.min(index + 2, 10))
    expect(images.filter((item) => item.src)).toHaveLength(index === 9 ? 1 : 2)
    const next = routineMotionNames[index + 1]
    if (next) await load(next + '.webp')
    view.rerender(show(1))
    advance(2999)
    expect(surface()?.dataset.clip).toBe(name)
    expect(end).not.toHaveBeenCalled()
    advance(1)
  }
  expect(end.mock.calls).toEqual([[{ ...ask(1, 'routine'), status: 'finished' }]])
  expect(images.filter((item) => item.src)).toHaveLength(0)
  expect(draw).toHaveBeenCalledTimes(300)
  view.rerender(show(1))
  expect(images).toHaveLength(10)
  view.rerender(show(2))
  await load('routine01.webp')
  expect(surface()?.dataset.clip).toBe('routine01')
})

it('preflights the whole choreography without URL fallback, permission or surprising automatic requests', async () => {
  const over = Object.fromEntries(
    routineMotionNames.map((name) => [name, sheet(name, { columns: 8, rows: 8, frames: 64, fps: 8 })]),
  )
  const missing = { ...routine, routine: sheet('forged') }
  Reflect.deleteProperty(missing, 'routine10')
  const view = render(demo({ actionSet: { chibi: routine } }))
  advance(60000)
  expect(images).toHaveLength(0)
  for (const [id, props] of [
    { actionSet: { chibi: missing } },
    { actionSet: { chibi: over } },
    {
      actionSet: {
        chibi: { ...routine, routine07: sheet('external', { src: 'https://elsewhere.test/seven.webp' }) },
      },
    },
    { motion: false },
  ].entries()) {
    view.rerender(show(id, props))
    expect(end).toHaveBeenLastCalledWith({ ...ask(id, 'routine'), status: 'unavailable' })
  }
  expect(images).toHaveLength(0)
  view.unmount()
  render(show(7, { defaultCollapsed: true }))
  expect(images).toHaveLength(0)
  expect(end).toHaveBeenLastCalledWith({ ...ask(7, 'routine'), status: 'unavailable' })
})

it('accepts exactly 60 seconds and allows an isolated numbered preview without implicit chaining', async () => {
  const atLimit = Object.fromEntries(
    routineMotionNames.map((name) => [name, sheet(name, { columns: 8, rows: 8, frames: 60, fps: 10 })]),
  )
  const view = render(show(1, { actionSet: { chibi: atLimit } }))
  expect(latest().src).toBe('./loie/routine01.webp')
  view.unmount()
  expect(end).not.toHaveBeenCalled()
  const action = ask(2, 'routine05')
  render(demo({ actionSet: { chibi: { routine05: sheet('fifth') } }, action }))
  await load('fifth.webp')
  expect(images.filter((image) => image.src)).toHaveLength(1)
  advance(400)
  expect(end.mock.calls).toEqual([[{ ...action, status: 'finished' }]])
})

it.each(['sleep', 'minimize', 'password', 'feedback', 'motion off', 'unmount'])(
  'retires the current and warm sheets on %s',
  async (reason) => {
    const scope = document.createElement('form')
    const secret = document.createElement('input')
    secret.type = 'password'
    scope.append(secret)
    document.body.append(scope)
    try {
      const tree = (motion = true) =>
        show(1, { scope, motion, actionSet: { chibi: { ...routine, password: sheet('privacy') } } })
      const view = render(tree())
      await load('routine01.webp')
      const early = images.slice()
      const late = latest().onload!
      if (reason === 'sleep') fireEvent.click(view.getByRole('button', { name: '休眠' }))
      if (reason === 'minimize') fireEvent.click(view.getByRole('button', { name: '收起星点' }))
      if (reason === 'password') act(() => secret.focus())
      if (reason === 'feedback') {
        notifyCompanion(scope, 'invalid')
        advance(85)
      }
      if (reason === 'motion off') view.rerender(tree(false))
      if (reason === 'unmount') view.unmount()
      expect(early).toHaveLength(2)
      expect(early.every((image) => !image.src)).toBe(true)
      act(late)
      if (reason === 'password') {
        await load('privacy.webp')
        expect(surface()?.dataset.clip).toBe('password')
      }
      advance(60000)
      expect(end.mock.calls).toEqual(
        reason === 'unmount' ? [] : [[{ ...ask(1, 'routine'), status: 'interrupted' }]],
      )
    } finally {
      scope.remove()
    }
  },
)

it('holds the last canvas until a delayed next decode and resumes across a paused boundary', async () => {
  const view = render(show(1))
  await load('routine01.webp')
  advance(3200)
  expect(draw.mock.calls.at(-1)?.slice(1, 3)).toEqual([240, 384])
  expect(surface()?.dataset.clip).toBe('routine01')
  view.rerender(show(1, { playbackPaused: true }))
  await load('routine02.webp')
  advance(6000)
  expect(surface()?.dataset.clip).toBe('routine01')
  expect(vi.getTimerCount()).toBe(0)
  expect(images).toHaveLength(2)
  view.rerender(show(1))
  expect(surface()?.dataset.clip).toBe('routine02')
  advance(1499)
  await load('routine03.webp')
  view.rerender(show(1, { playbackPaused: true }))
  advance(7000)
  view.rerender(show(1))
  advance(1500)
  expect(surface()?.dataset.clip).toBe('routine02')
  advance(1)
  expect(surface()?.dataset.clip).toBe('routine03')
  expect(end).not.toHaveBeenCalled()
})

it.each(['bad sheet', 'timeout', 'network'])(
  'reports one unavailable result for a failed prefetch (%s)',
  async (reason) => {
    render(show(1))
    await load('routine01.webp')
    const stale = latest().onload!
    if (reason === 'timeout') advance(15000)
    else if (reason === 'bad sheet') {
      latest().naturalWidth = 385
      await load('routine02.webp')
    } else act(() => latest().onerror?.())
    act(stale)
    advance(60000)
    expect(end.mock.calls).toEqual([[{ ...ask(1, 'routine'), status: 'unavailable' }]])
    expect(images.filter((item) => item.src)).toHaveLength(0)
    expect(surface()?.dataset.clip).toBeUndefined()
  },
)

it('cancels old scope work and late decodes, tolerates replay, a new request and a background exit', async () => {
  const scope = document.createElement('form')
  const view = render(show(1, { scope }))
  await load('routine01.webp')
  const old = latest()
  let finish!: () => void
  old.decode.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      finish = resolve
    }),
  )
  act(() => old.onload?.())
  view.rerender(show(1, { scope: document.createElement('form') }))
  expect(end.mock.calls).toEqual([[{ ...ask(1, 'routine'), status: 'interrupted' }]])
  expect(images.filter((item) => item.src)).toHaveLength(0)
  view.rerender(show(2, { scope }))
  await load('routine01.webp')
  await act(async () => finish())
  expect(surface()?.dataset.clip).toBe('routine01')
  view.rerender(
    demo({
      scope,
      actionSet: { chibi: { ...routine, sidestep: sheet('step') } },
      action: ask(3, 'sidestep'),
    }),
  )
  await load('step.webp')
  expect(images.filter((item) => item.src)).toHaveLength(1)
  expect(end).toHaveBeenLastCalledWith({ ...ask(2, 'routine'), status: 'interrupted' })
  advance(400)
  view.rerender(show(4, { scope }))
  await load('routine01.webp')
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  fireEvent(document, new Event('visibilitychange'))
  expect(images.filter((item) => item.src)).toHaveLength(0)
  expect(end).toHaveBeenLastCalledWith({ ...ask(4, 'routine'), status: 'interrupted' })
  hidden.mockReturnValue(false)
  fireEvent(document, new Event('visibilitychange'))
  expect(surface()?.dataset.clip).toBeUndefined()
  expect(end).toHaveBeenCalledTimes(4)
})

it.each(['visible', 'offscreen', 'manual', 'newer manual', 'password'])(
  'retains an initial native validation only for a visible, unoccupied mount (%s)',
  async (kind) => {
    let show!: (visible: boolean) => void
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
          show = (visible) => act(() => cb([{ isIntersecting: visible }]))
        }
        observe() {}
        disconnect() {}
      },
    )
    const scope = document.createElement('form')
    const field = document.createElement('input')
    field.required = true
    const password = document.createElement('input')
    password.type = 'password'
    scope.append(field, password)
    document.body.append(scope)
    const tree = (manual: boolean) =>
      demo({
        scope,
        mode: 'floating',
        actionSet:
          kind === 'visible' || kind === 'offscreen'
            ? undefined
            : { chibi: { dance: sheet('dance'), password: sheet('private') } },
        action: manual ? ask(1) : undefined,
      })
    try {
      const view = render(tree(kind === 'manual'))
      if (kind === 'password') password.focus()
      expect(scope.checkValidity()).toBe(false)
      if (kind === 'offscreen') show(false)
      show(true)
      if (kind === 'newer manual') view.rerender(tree(true))
      if (kind.includes('manual')) await load('dance.webp')
      if (kind === 'password') await load('private.webp')
      advance(85)
      const group = view.getByRole('group')
      expect(group.dataset.reaction).toBe(kind === 'visible' ? 'invalid' : undefined)
      if (kind === 'visible')
        expect(group.querySelector('.au-ca')?.getAttribute('data-pose')).toBe('question')
      if (kind.includes('manual')) expect(surface()?.dataset.clip).toBe('dance')
      if (kind === 'password') expect(surface()?.dataset.clip).toBe('password')
      expect(end).not.toHaveBeenCalled()
      show(false)
      expect(scope.checkValidity()).toBe(false)
      advance(3000)
      show(true)
      advance(85)
      expect(group.dataset.reaction).toBeUndefined()
      view.unmount()
    } finally {
      scope.remove()
    }
  },
)

it('uses safe rotation intervals and draws only after an uninterrupted quiet period', async () => {
  expect(idleInterval()).toBeUndefined()
  expect(idleInterval(false)).toBeUndefined()
  expect(idleInterval(true)).toEqual([15000, 35000])
  expect(idleInterval({ minDelay: NaN, maxDelay: Infinity })).toEqual([15000, 35000])
  expect(idleInterval({ minDelay: 1234567, maxDelay: -1000 })).toEqual([3000, 300000])
  expect(idleInterval({ minDelay: 5555.9, maxDelay: 5100 })).toEqual([5100, 5555])
  const scope = document.createElement('section')
  const tree = (props: DeskCompanionProps = {}) =>
    demo({ scope, actionSet: allActions, idleRotation: fast, ...props })
  const view = render(tree())
  await load('idle.webp')
  advance(2999)
  notifyCompanion(scope, 'warning')
  advance(1)
  expect(images).toHaveLength(1)
  advance(84)
  await load('warning.webp')
  advance(1900)
  advance(2999)
  expect(images).toHaveLength(2)
  view.rerender(tree({ playbackPaused: true }))
  expect(vi.getTimerCount()).toBe(0)
  advance(30000)
  view.rerender(tree())
  advance(2999)
  expect(images).toHaveLength(2)
  advance(1)
  expect(images).toHaveLength(3)
  const pending = latest()
  const late = pending.onload!
  view.rerender(tree({ idleRotation: false }))
  expect(pending.src).toBe('')
  act(late)
  expect(surface()?.dataset.clip).toBe('idle')
  expect(draw.mock.calls.at(-1)?.[0]).not.toBe(pending)
  view.rerender(tree({ motion: false }))
  expect(vi.getTimerCount()).toBe(0)
  expect(images.every((image) => !image.src)).toBe(true)
})

it('returns to the held frame on visibility recovery and releases it when a focused field is removed', async () => {
  const scope = document.createElement('section')
  const password = document.createElement('input')
  password.type = 'password'
  scope.append(password)
  document.body.append(scope)
  try {
    password.focus()
    const view = render(demo({ scope, actionSet: allActions, idleRotation: fast }))
    await load('password.webp')
    advance(400)
    expect(surface()?.dataset.clip).toBe('password')
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    expect(surface()).toBeNull()
    expect(images.every((item) => !item.src)).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    await load('password.webp')
    expect(draw.mock.calls.at(-1)?.slice(1, 3)).toEqual([192, 256])
    expect(vi.getTimerCount()).toBe(0)
    await act(async () => password.remove())
    expect(surface()?.dataset.clip).toBeUndefined()
    await load('idle.webp')
    expect(surface()?.dataset.clip).toBe('idle')
    view.unmount()
  } finally {
    scope.remove()
  }
})

it('lets an explicit password preview finish once but cancels a late real focus clip on blur', async () => {
  const scope = document.createElement('form')
  const field = document.createElement('input')
  field.type = 'password'
  scope.append(field)
  document.body.append(scope)
  try {
    const tree = (action?: CompanionAction) => demo({ scope, actionSet: allActions, action })
    const view = render(tree(ask(1, 'password')))
    await load('password.webp')
    advance(400)
    expect(end).toHaveBeenCalledWith({ ...ask(1, 'password'), status: 'finished' })
    await load('idle.webp')
    view.rerender(tree(ask(2, 'ribbon')))
    await load('ribbon.webp')
    act(() => field.focus())
    expect(end).toHaveBeenLastCalledWith({ ...ask(2, 'ribbon'), status: 'interrupted' })
    const late = latest()
    expect(late.src).toBe('./loie/password.webp')
    const deliver = late.onload!
    act(() => field.blur())
    act(deliver)
    expect(late.src).toBe('')
    expect(surface()?.dataset.clip).not.toBe('password')
    expect(end).toHaveBeenCalledTimes(2)
    advance(0) // Let the DOM dispatch its immediate selection-change tasks.
    expect(vi.getTimerCount()).toBe(1) // Only the replacement idle decode remains.
    view.unmount()
  } finally {
    scope.remove()
  }
})

it('buffers a first committed signal until intersection, ignoring hidden, detached or moved sources', async () => {
  let intersect!: (visible: boolean) => void
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
        intersect = (value) => act(() => cb([{ isIntersecting: value }]))
      }
      observe() {}
      disconnect() {}
    },
  )
  const scope = document.createElement('section')
  const trigger = document.createElement('template')
  const frame = document.createElement('iframe')
  scope.append(trigger, frame)
  document.body.append(scope)
  try {
    const view = render(demo({ scope, actionSet: allActions }))
    await act(async () => notifyCompanionFrom(trigger, 'warning'))
    expect(images).toHaveLength(0)
    intersect(true)
    await load('idle.webp')
    advance(85)
    await load('warning.webp')
    advance(2300)
    scope.hidden = true
    await act(async () => notifyCompanionFrom(trigger, 'success'))
    scope.hidden = false
    await act(async () => {
      notifyCompanionFrom(trigger, 'info')
      trigger.remove()
    })
    scope.append(trigger)
    await act(async () => {
      notifyCompanionFrom(trigger, 'error')
      frame.contentDocument!.body.append(trigger)
    })
    advance(85)
    expect(images).toHaveLength(2)
    view.unmount()
  } finally {
    scope.remove()
  }
})

it('rotates 20 real slots in shuffled rounds, without preloading, repeats or extra owner commits', async () => {
  const commits = vi.fn()
  const tree = () => (
    <Profiler id="rotation" onRender={commits}>
      {demo({ actionSet: allActions, idleRotation: { ...fast } })}
    </Profiler>
  )
  const view = render(tree())
  expect(images).toHaveLength(1)
  await load('idle.webp')
  advance(1500)
  view.rerender(tree())
  const renders = commits.mock.calls.length
  const seen: string[] = []
  for (let i = 0; i < 40; ++i) {
    advance(i === 0 ? 1499 : 2999)
    expect(surface()?.dataset.clip).toBe('idle')
    expect(images).toHaveLength(i + 1)
    advance(1)
    const src = latest().src.split('/').pop()!
    await load(src)
    const name = surface()!.dataset.clip!
    expect(src).toBe(name + '.webp')
    expect(name).not.toBe(seen.at(-1))
    seen.push(name)
    advance(400)
    expect(surface()?.dataset.clip).toBe('idle')
    expect(images.filter((item) => item.src)).toHaveLength(2)
  }
  for (const round of [seen.slice(0, 20), seen.slice(20)])
    expect(new Set(round)).toEqual(new Set(idleMotionNames))
  expect(commits).toHaveBeenCalledTimes(renders)
  expect(end).not.toHaveBeenCalled()
})

it('leaves a quiet gap after manual playback and retires a failed idle sheet without spinning', async () => {
  const set = { chibi: { ribbon: sheet('ribbon'), dance: sheet('dance') } }
  const tree = (props: DeskCompanionProps = {}) => demo({ actionSet: set, idleRotation: fast, ...props })
  const view = render(tree({ idleRotation: false }))
  advance(200000)
  expect(images).toHaveLength(0)
  view.rerender(tree())
  advance(2999)
  view.rerender(tree({ action: ask(1) }))
  await load('dance.webp')
  advance(400)
  expect(end).toHaveBeenCalledWith({ ...ask(1), status: 'finished' })
  advance(2999)
  expect(images).toHaveLength(1)
  advance(1)
  expect(latest().src).toBe('./loie/ribbon.webp')
  act(() => latest().onerror?.())
  advance(600000)
  expect(images).toHaveLength(2)
  expect(surface()?.dataset.clip).toBeUndefined()
  expect(vi.getTimerCount()).toBe(0)
})

it.each(['before', 'after'])(
  'keeps password focus %s mounting local to the nested form',
  async (when) => {
    const scope = document.createElement('section')
    const form = document.createElement('form')
    const field = document.createElement('input')
    field.type = 'password'
    form.append(field)
    scope.append(form)
    document.body.append(scope)
    try {
      if (when === 'before') field.focus()
      render(
        <>
          <DeskCompanion scope={scope} actionSet={{ chibi: { password: sheet('parent') } }} />
          <DeskCompanion scope={form} actionSet={{ chibi: { password: sheet('local') } }} />
        </>,
      )
      if (when === 'after') act(() => field.focus())
      expect(images.map((image) => image.src)).toEqual(['./loie/local.webp'])
      await load('local.webp')
      expect(document.querySelectorAll('canvas[data-clip="password"]')).toHaveLength(1)
      act(() => field.blur())
      expect(document.querySelectorAll('canvas[data-clip="password"]')).toHaveLength(0)
      advance(0) // Dispatch the DOM's focus/blur selection-change tasks.
    } finally {
      scope.remove()
    }
  },
)

it('holds the last password frame without reading input data, preserving privacy through reveal and field switches', async () => {
  const scope = document.createElement('form')
  const field = document.createElement('input')
  const other = document.createElement('input')
  const plain = document.createElement('input')
  const reveal = document.createElement('div')
  field.type = 'password'
  field.readOnly = true
  reveal.dataset.auSensitive = ''
  reveal.append(other)
  scope.append(field, reveal, plain)
  document.body.append(scope)
  const trap = vi.fn(() => {
    throw new Error('sensitive read')
  })
  Object.defineProperty(field, 'value', { get: trap })
  const tree = () =>
    demo({
      scope,
      actionSet: { chibi: { ...allActions.chibi, typing: sheet('typing') } },
      idleRotation: fast,
    })
  try {
    const view = render(tree())
    await load('idle.webp')
    act(() => field.focus())
    await load('password.webp')
    advance(300)
    expect(draw.mock.calls.at(-1)!.slice(1, 3)).toEqual([192, 256])
    const held = draw.mock.calls.length
    field.type = 'text'
    for (let i = 0; i < 50; ++i)
      field.dispatchEvent(
        Object.defineProperty(new InputEvent('input', { bubbles: true }), 'data', { get: trap }),
      )
    field.dispatchEvent(
      Object.defineProperty(new KeyboardEvent('keydown', { bubbles: true }), 'key', { get: trap }),
    )
    act(() => other.focus())
    fireEvent.input(other)
    view.rerender(tree())
    notifyCompanion(scope, 'saved')
    advance(90000)
    expect(trap).not.toHaveBeenCalled()
    expect(surface()?.dataset.clip).toBe('password')
    expect(draw.mock.calls.length).toBe(held)
    expect(vi.getTimerCount()).toBe(0)
    act(() => plain.focus())
    expect(surface()?.dataset.clip).toBe('idle')
    fireEvent.input(plain)
    advance(85)
    await load('typing.webp')
    expect(surface()?.dataset.clip).toBe('typing')
    view.unmount()
  } finally {
    scope.remove()
  }
})

it('routes scoped signals only to the nearest registered visible boundary and skips old packs without a reply', async () => {
  const outer = document.createElement('section')
  const inner = document.createElement('section')
  const source = document.createElement('template')
  outer.append(inner)
  inner.append(source)
  document.body.append(outer)
  const skin = {
    name: 'A',
    chibi: './a.png',
    classic: './b.png',
    replies: { error: 'Try again', info: 'Received' },
  }
  try {
    notifyCompanionFrom(source, 'info')
    notifyCompanionFrom(source, 'error')
    const view = render(
      <>
        <DeskCompanion scope={outer} skin={skin} />
        <DeskCompanion scope={inner} skin={skin} />
        <DeskCompanion scope={inner} skin={skin} />
        <DeskCompanion scope={inner} />
      </>,
    )
    await act(async () => {})
    advance(85)
    const state = () => view.getAllByRole('group').map((el) => el.dataset.reaction)
    expect(state()).toEqual([undefined, 'error', 'error', undefined])
    expect(view.getAllByText('Try again')).toHaveLength(2)
    advance(2300)
    outer.setAttribute('aria-hidden', 'true')
    notifyCompanionFrom(source, 'info')
    await act(async () => {})
    advance(85)
    expect(state()).toEqual([undefined, undefined, undefined, undefined])
    outer.removeAttribute('aria-hidden')
    notifyCompanion(outer, 'info')
    advance(85)
    expect(state()).toEqual(['info', undefined, undefined, undefined])
  } finally {
    outer.remove()
  }
})

it('never accepts a password focus signal through the business event channel', async () => {
  const scope = document.createElement('form')
  render(demo({ scope, actionSet: allActions }))
  await load('idle.webp')
  for (const name of reactionMotionNames) {
    if (name === 'password') {
      // @ts-expect-error A plain signal cannot simulate sensitive focus.
      notifyCompanion(scope, 'password')
      advance(85)
      expect(images).toHaveLength(1)
    } else {
      notifyCompanion(scope, name)
      advance(85)
      await load(name + '.webp')
      expect(surface()?.dataset.clip).toBe(name)
      advance(2300)
    }
  }
})
it('renders no server canvas and loops in place without rendering the owner or requesting other slots', async () => {
  const renderCount = vi.fn()
  const tree = () => (
    <Profiler id="watch" onRender={renderCount}>
      {demo({ actionSet: { ...actions, chibi: { ...actions.chibi } } })}
    </Profiler>
  )
  expect(renderToString(tree())).not.toMatch(/<canvas|\.webp/)
  const view = render(tree())
  expect(surface()?.dataset.clip).toBeUndefined()
  await load('idle.webp')
  const before = renderCount.mock.calls.length
  advance(890)
  expect(draw).toHaveBeenCalledTimes(9)
  expect(surface()?.dataset.clip).toBe('idle')
  expect(renderCount).toHaveBeenCalledTimes(before)
  view.rerender(tree())
  advance(10)
  expect(draw.mock.calls.at(-1)?.slice(1, 3)).toEqual([192, 0])
  expect(images).toHaveLength(1)
  expect(end).not.toHaveBeenCalled()
})

it('plays commands once, including manual idle, with the latest callback and one result per request', async () => {
  const view = render(demo({ action: ask(1) }))
  await load('dance.webp')
  const next = vi.fn()
  view.rerender(demo({ action: ask(1), onActionEnd: next }))
  advance(399)
  expect(next).not.toHaveBeenCalled()
  advance(1)
  expect(next.mock.calls).toEqual([[{ ...ask(1), status: 'finished' }]])
  expect(end).not.toHaveBeenCalled()
  await load('idle.webp')
  view.rerender(demo({ action: ask(1) }))
  expect(surface()?.dataset.clip).toBe('idle')
  view.rerender(demo({ action: ask('again', 'idle') }))
  advance(900)
  expect(end.mock.calls).toEqual([[{ ...ask('again', 'idle'), status: 'finished' }]])
  expect(surface()?.dataset.clip).toBe('idle')
  view.rerender(demo({ action: ask(2) }))
  expect(surface()?.dataset.clip).toBe('dance')
  expect(images).toHaveLength(2)
})

it('interrupts pending decodes once, ignores stale work, and removes a cleared request', async () => {
  const view = render(demo({ action: ask(1) }))
  const old = latest()
  let finish!: () => void
  old.decode.mockReturnValueOnce(
    new Promise<void>((r) => {
      finish = r
    }),
  )
  act(() => old.onload?.())
  view.rerender(demo({ action: ask(2, 'hello') }))
  expect(old.src).toBe('')
  await load('hello.webp')
  await act(async () => finish())
  expect(surface()?.dataset.clip).toBe('hello')
  view.rerender(demo())
  expect(end.mock.calls).toEqual([
    [{ ...ask(1), status: 'interrupted' }],
    [{ ...ask(2, 'hello'), status: 'interrupted' }],
  ])
  expect(surface()?.dataset.clip).toBeUndefined()
  view.unmount()
  advance(30000)
  expect(end).toHaveBeenCalledTimes(2)
})

it('pauses and resumes the same frame, retaining the remainder of the original deadline', async () => {
  const view = render(demo({ action: ask('a') }))
  await load('dance.webp')
  advance(130)
  view.rerender(demo({ action: ask('a'), playbackPaused: true }))
  const frames = draw.mock.calls.length
  advance(40000)
  expect(vi.getTimerCount()).toBe(0)
  expect(draw).toHaveBeenCalledTimes(frames)
  expect(end).not.toHaveBeenCalled()
  view.rerender(demo({ action: ask('a') }))
  advance(269)
  expect(end).not.toHaveBeenCalled()
  advance(1)
  expect(end).toHaveBeenCalledWith({ ...ask('a'), status: 'finished' })
})

it('waits offscreen without preloading, interrupts on exit and never resumes a stale command', async () => {
  let show!: (visible: boolean) => void
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
        show = (visible) => act(() => cb([{ isIntersecting: visible }]))
      }
      observe() {}
      disconnect() {}
    },
  )
  const tree = (id: number) => <StrictMode>{demo({ action: ask(id) })}</StrictMode>
  const view = render(tree(1))
  show(false)
  expect(images).toHaveLength(0)
  expect(end).not.toHaveBeenCalled()
  view.rerender(tree(2))
  expect(end.mock.calls).toEqual([[{ ...ask(1), status: 'interrupted' }]])
  show(true)
  await load('dance.webp')
  const canvas = surface()!
  show(false)
  expect([canvas.width, canvas.height]).toEqual([0, 0])
  expect(vi.getTimerCount()).toBe(0)
  expect(end).toHaveBeenLastCalledWith({ ...ask(2), status: 'interrupted' })
  show(true)
  await load('idle.webp')
  advance(400)
  expect(end).toHaveBeenCalledTimes(2)
  expect(images.filter((image) => image.src)).toHaveLength(1)
})

it('keeps manual playback out of custom skins, static mode and other proportions', async () => {
  const view = render(demo({ action: ask(1), variant: 'classic' }))
  await load('dance-c.png')
  view.rerender(demo({ action: ask(1), variant: 'chibi' }))
  expect(end).toHaveBeenLastCalledWith({ ...ask(1), status: 'interrupted' })
  await load('idle.webp')
  const skin = { name: 'External', chibi: './outside.png', classic: './other.png' }
  view.rerender(demo({ action: ask(2), skin }))
  expect(surface()).toBeNull()
  expect(end).toHaveBeenLastCalledWith({ ...ask(2), status: 'unavailable' })
  expect(view.container.querySelector('img')?.getAttribute('src')).toBe(skin.chibi)
  view.rerender(demo({ action: ask(3), motion: false }))
  expect(end).toHaveBeenLastCalledWith({ ...ask(3), status: 'unavailable' })
  expect(surface()).toBeNull()
  expect(images.filter((image) => image.src)).toHaveLength(0)
})

it('releases on minimize and rest, reports only real changes, then resumes idle', async () => {
  const fold = vi.fn(),
    sleep = vi.fn()
  const view = render(demo({ action: ask(1), onCollapsedChange: fold, onSleepChange: sleep }))
  expect(fold).not.toHaveBeenCalled()
  expect(sleep).not.toHaveBeenCalled()
  await load('dance.webp')
  fireEvent.click(view.getByRole('button', { name: '收起星点' }))
  expect(end).toHaveBeenCalledWith({ ...ask(1), status: 'interrupted' })
  expect(surface()).toBeNull()
  expect(vi.getTimerCount()).toBe(0)
  fireEvent.click(view.getByRole('button', { name: '展开星点' }))
  expect(fold.mock.calls).toEqual([[true], [false]])
  await load('idle.webp')
  fireEvent.click(view.getByRole('button', { name: '休眠' }))
  await load('sleep.webp')
  expect(draw.mock.calls.at(-1)?.slice(1, 3)).toEqual([192, 256])
  expect(vi.getTimerCount()).toBe(0)
  fireEvent.click(view.getAllByRole('button', { name: '唤醒' })[0])
  expect(sleep.mock.calls).toEqual([[true], [false]])
  await load('idle.webp')
})

it.each(['chibi', 'classic'] as const)(
  'discards only typing queued before a new %s request',
  async (variant) => {
    const form = document.createElement('form')
    const field = document.createElement('textarea')
    form.append(field)
    const actionSet = { [variant]: { heart: sheet('heart'), typing: sheet('typing') } }
    const tree = (action?: CompanionAction) => demo({ variant, scope: form, actionSet, action })
    const view = render(tree())
    fireEvent.input(field)
    advance(84)
    view.rerender(tree(ask(1, 'heart')))
    await load('heart.webp')
    advance(1)
    expect(end).not.toHaveBeenCalled()
    expect(surface()?.dataset.clip).toBe('heart')

    fireEvent.input(field)
    advance(40)
    view.rerender(tree(ask(1, 'heart')))
    advance(44)
    expect(end).not.toHaveBeenCalled()
    advance(1)
    expect(end.mock.calls).toEqual([[{ ...ask(1, 'heart'), status: 'interrupted' }]])
    await load('typing.webp')
    view.rerender(tree(ask(2, 'heart')))
    expect(surface()?.dataset.clip).toBe('heart')
    fireEvent.input(field)
    advance(85)
    expect(end).toHaveBeenLastCalledWith({ ...ask(2, 'heart'), status: 'interrupted' })
    expect(surface()?.dataset.clip).toBe('typing')
  },
)

it('does not discard a queued save when a manual request supersedes typing', async () => {
  const scope = document.createElement('form')
  const field = document.createElement('textarea')
  scope.append(field)
  const view = render(demo({ scope }))
  fireEvent.input(field)
  notifyCompanion(scope, 'saved')
  advance(84)
  view.rerender(demo({ scope, action: ask(1) }))
  await load('dance.webp')
  advance(1)
  expect(end.mock.calls).toEqual([[{ ...ask(1), status: 'interrupted' }]])
  await load('saved.webp')
})

it('prioritizes local interaction, plays automatic slots and falls back to the actual still for a missing slot', async () => {
  const form = document.createElement('form')
  const field = document.createElement('textarea')
  form.append(field)
  const view = render(demo({ scope: form, action: ask(1) }))
  await load('dance.webp')
  fireEvent.input(field)
  advance(85)
  expect(end).toHaveBeenCalledWith({ ...ask(1), status: 'interrupted' })
  await load('typing.webp')
  notifyCompanion(form, 'saved')
  advance(85)
  await load('saved.webp')
  notifyCompanion(form, 'invalid')
  advance(85)
  expect(surface()?.dataset.clip).toBeUndefined()
  expect(view.container.querySelector('.au-ca')?.getAttribute('data-pose')).toBe('question')
  advance(1900)
  await load('idle.webp')
  expect(end).toHaveBeenCalledTimes(1)
})

it('rejects bad paths, bogus dimensions and absent or inherited slots without trusting getters', async () => {
  const getter = vi.fn(() => sheet('read'))
  const inherited = Object.create({ dance: sheet('dance') })
  Object.defineProperty(inherited, 'lookup', { get: getter })
  const invalid = [
    inherited,
    inherited,
    ...[
      'https://other.test/sheet.webp',
      '//cross.png',
      '../outside.png',
      './x/../trick.png',
      './path%2foutside.webp',
      './a.svg',
      './a.png?q',
    ].map((src) => ({ dance: sheet('bad', { src }) })),
    { dance: sheet('bad', { fps: 0 }) },
  ]
  const view = render(demo({ actionSet: undefined }))
  invalid.forEach((chibi, id) => {
    const action = ask(id, id === 1 ? 'lookup' : 'dance')
    view.rerender(demo({ actionSet: { chibi }, action }))
    expect(end).toHaveBeenLastCalledWith({ ...action, status: 'unavailable' })
  })
  expect(getter).not.toHaveBeenCalled()
  expect(images).toHaveLength(0)
  view.rerender(demo({ action: ask('large'), actionSet: { chibi: { dance: sheet('bad') } } }))
  latest().naturalWidth = 5000
  await load('bad.webp')
  expect(end).toHaveBeenLastCalledWith({ ...ask('large'), status: 'unavailable' })
  expect(surface()?.dataset.clip).toBeUndefined()
  expect(draw).not.toHaveBeenCalled()
})
