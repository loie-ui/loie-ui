import { Profiler, StrictMode } from 'react'
import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DeskCompanion, notifyCompanion } from '../../packages/ui/src/companion'
import { CompanionArt } from '../../packages/ui/src/companion/CompanionArt'
import { createReactions, listenToCompanion } from '../../packages/ui/src/companion/events'
import { ThemeProvider } from '../../packages/ui/src/provider'
import { renderToString } from 'react-dom/server'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

describe('Local companion reactions', () => {
  it('commits a single frame per style change and keeps only a previously visible resting pose', () => {
    const commit = vi.fn()
    const art = (variant: 'chibi' | 'classic', visible: boolean, action: 'idle' | 'wave' = 'idle') => (
      <StrictMode>
        <Profiler id="still" onRender={commit}>
          <CompanionArt
            key={variant}
            variant={variant}
            visible={visible}
            action={action}
            paused={false}
          />
        </Profiler>
      </StrictMode>
    )
    const view = render(art('chibi', false))
    const pose = () => view.container.querySelector<HTMLElement>('.au-ca')?.dataset.pose
    expect(pose()).toBeUndefined()
    view.rerender(art('chibi', true))
    expect(pose()).toBe('chibi')
    view.rerender(art('chibi', true, 'wave'))
    expect(pose()).toBe('wave')
    view.rerender(art('chibi', false))
    expect(pose()).toBe('chibi')
    view.rerender(art('classic', true))
    expect(pose()).toBe('classic')
    view.rerender(art('chibi', true))
    expect(pose()).toBe('chibi')
    expect(commit).toHaveBeenCalledTimes(6)
  })

  it('stays in the page flow unless a host asks for floating', () => {
    const view = render(<DeskCompanion />)
    const pet = view.getByRole('group')
    expect(pet.dataset.placement).toBe('inline')
    expect(view.queryByRole('button', { name: '贴边探头' })).toBeNull()
    view.rerender(<DeskCompanion mode="floating" />)
    expect(pet.dataset.placement).toBe('floating')
  })
  it('coalesces duplicates and picks a validation error over competing signals', () => {
    const show = vi.fn()
    const queue = createReactions(show)
    const baseline = vi.getTimerCount()
    for (let i = 0; i < 10000; i++) {
      queue.offer('disabled')
      queue.offer('saved')
    }
    queue.offer('invalid')
    queue.offer('saved')
    expect(vi.getTimerCount()).toBe(baseline + 1)
    advance(84)
    expect(show).not.toHaveBeenCalled()
    advance(1)
    expect(show.mock.calls).toEqual([['invalid']])
    queue.offer('disabled')
    advance(1900)
    expect(show.mock.calls).toEqual([['invalid'], [null]])
    queue.offer('invalid')
    advance(300)
    expect(show).toHaveBeenCalledTimes(2)
    queue.offer('invalid')
    advance(85)
    expect(show).toHaveBeenCalledTimes(3)
    queue.dispose()
    expect(vi.getTimerCount()).toBe(baseline)
  })

  it('keeps fixed deadlines during continuous traffic and releases all work on disposal', () => {
    const show = vi.fn()
    const queue = createReactions(show)
    const baseline = vi.getTimerCount()
    for (let i = 0; i < 600; i++) {
      queue.offer('disabled')
      if (i % 4 === 0) queue.offer('invalid')
      advance(10)
      expect(vi.getTimerCount()).toBeLessThanOrEqual(baseline + 2)
    }
    expect(show.mock.calls.filter(([x]) => x === 'invalid')).toHaveLength(3)
    queue.offer('saved')
    queue.dispose()
    expect(vi.getTimerCount()).toBe(baseline)
    const calls = show.mock.calls.length
    advance(5000)
    expect(show).toHaveBeenCalledTimes(calls)
  })

  it('lets a confirmed save clear an earlier warning after a fast correction', () => {
    const show = vi.fn()
    const queue = createReactions(show)
    queue.offer('invalid')
    advance(100)
    queue.offer('saved')
    advance(100)
    expect(show.mock.calls).toEqual([['invalid'], ['saved']])
    queue.dispose()
  })

  it('is confined to its scope, does not read input values, and never treats submit as saved', () => {
    const form = document.createElement('form')
    const secret = document.createElement('input')
    const get = vi.fn(() => 'PRIVATE')
    Object.defineProperty(secret, 'value', { get })
    const button = document.createElement('button')
    button.setAttribute('aria-disabled', 'true')
    form.append(secret, button)
    const react = vi.fn()
    const detach = listenToCompanion(form, react)
    fireEvent.invalid(document.createElement('input'))
    notifyCompanion(secret, 'saved')
    form.dispatchEvent(new CustomEvent('au:companion', { detail: { message: 'PRIVATE' } }))
    fireEvent.submit(form)
    fireEvent.keyDown(secret, { key: 'Enter' })
    fireEvent.keyDown(button, { key: 'Enter', repeat: true })
    expect(react).not.toHaveBeenCalled()
    fireEvent.invalid(secret)
    fireEvent.keyDown(button, { key: ' ' })
    notifyCompanion(form, 'saved')
    detach()
    notifyCompanion(form, 'saved')
    fireEvent.invalid(secret)
    fireEvent.keyDown(button, { key: 'Enter' })
    expect(react.mock.calls).toEqual([['invalid'], ['disabled'], ['saved']])
    expect(get).not.toHaveBeenCalled()
  })

  it.each(['invalid', 'disabled', 'typing'])(
    'confines native %s feedback to the closest workspace',
    (event) => {
      const page = document.createElement('section')
      const area = document.createElement('form')
      const field = document.createElement('input')
      const blocked = document.createElement('button')
      blocked.setAttribute('aria-disabled', 'true')
      area.append(field, blocked)
      page.append(area)
      const view = render(
        <>
          <DeskCompanion variant="chibi" scope={page} />
          <DeskCompanion variant="chibi" scope={area} />
        </>,
      )
      const [parent, local] = view.getAllByRole('group')
      const trigger = () => {
        if (event === 'invalid') fireEvent.invalid(field)
        if (event === 'disabled') fireEvent.pointerDown(blocked)
        if (event === 'typing') fireEvent.input(field)
        advance(100)
      }
      const hasReaction = (group: HTMLElement) =>
        event === 'typing'
          ? !!group.querySelector('[data-pose="typing"]')
          : group.dataset.reaction === event
      trigger()
      expect(hasReaction(local)).toBe(true)
      expect(hasReaction(parent)).toBe(false)
      fireEvent.click(within(local).getByRole('button', { name: '休眠' }))
      advance(3000)
      trigger()
      expect(hasReaction(parent)).toBe(false)
      view.rerender(<DeskCompanion variant="chibi" scope={page} />)
      trigger()
      expect(hasReaction(view.getByRole('group'))).toBe(true)
    },
  )

  it('cleans up queued signals on scope change, sleep, minimize, page hide and unmount', () => {
    const a = document.createElement('form'),
      b = document.createElement('form')
    const view = render(<DeskCompanion scope={a} />)
    const group = view.getByRole('group')
    const controls = within(group)
    const notify = () => notifyCompanion(b, 'invalid')
    notifyCompanion(a, 'saved')
    view.rerender(<DeskCompanion scope={b} />)
    notifyCompanion(a, 'saved')
    advance(130)
    expect(group.dataset.reaction).toBeUndefined()
    notify()
    fireEvent.click(controls.getByRole('button', { name: '休眠' }))
    advance(100)
    expect(group.dataset.action).toBe('sleep')
    expect(group.dataset.reaction).toBeUndefined()
    fireEvent.click(controls.getAllByRole('button', { name: '唤醒' })[0])
    fireEvent.click(controls.getByRole('button', { name: '收起星点' }))
    notify()
    advance(100)
    expect(group.dataset.reaction).toBeUndefined()
    fireEvent.click(controls.getByRole('button', { name: '展开星点' }))
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    notify()
    advance(100)
    expect(group.dataset.paused).toBe('true')
    expect(group.dataset.reaction).toBeUndefined()
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    notify()
    advance(100)
    expect(group.dataset.reaction).toBe('invalid')
    expect(group.querySelector('[aria-live]')).toBeNull()
    view.unmount()
    expect(vi.getTimerCount()).toBe(0)
    notify()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('releases local and visibility listeners and observers after repeated mounts', () => {
    const scope = document.createElement('form')
    const attach = vi.spyOn(scope, 'addEventListener')
    const detach = vi.spyOn(scope, 'removeEventListener')
    const watch = vi.spyOn(document, 'addEventListener')
    const unwatch = vi.spyOn(document, 'removeEventListener')
    const media = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }
    vi.stubGlobal('matchMedia', () => media)
    const disconnect = vi.fn()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(private receive: (entries: { isIntersecting: boolean }[]) => void) {}
        observe() {
          this.receive([{ isIntersecting: true }])
        }
        disconnect = disconnect
      },
    )
    for (let i = 0; i < 8; i++) {
      const view = render(<DeskCompanion variant="chibi" scope={scope} />)
      notifyCompanion(scope, 'saved')
      view.unmount()
    }
    expect(disconnect).toHaveBeenCalledTimes(8)
    for (const type of [
      'focusin',
      'focusout',
      'input',
      'keydown',
      'pointerdown',
      'invalid',
      'au:companion',
    ])
      expect(attach.mock.calls.filter(([event]) => event === type)).toHaveLength(8)
    expect(attach).toHaveBeenCalledTimes(56)
    expect(detach.mock.calls).toEqual(attach.mock.calls)
    expect(media.removeEventListener.mock.calls).toEqual(media.addEventListener.mock.calls)
    expect(unwatch.mock.calls.filter(([name]) => name === 'visibilitychange')).toEqual(
      watch.mock.calls.filter(([name]) => name === 'visibilitychange'),
    )
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps the typing pose local, ignores passwords and coalesces a long edit', () => {
    const scope = document.createElement('form')
    const field = document.createElement('textarea')
    const password = document.createElement('input')
    password.type = 'password'
    const read = vi.fn(() => 'PRIVATE')
    Object.defineProperty(field, 'value', { get: read })
    scope.append(field, password)
    const view = render(<DeskCompanion variant="chibi" scope={scope} />)
    const group = view.getByRole('group', { name: '星点' })
    const pose = () => group.querySelector<HTMLElement>('.au-ca')?.dataset.pose
    fireEvent.input(password)
    fireEvent.input(document.createElement('input'))
    advance(100)
    expect(pose()).toBe('chibi')
    for (let i = 0; i < 25; i++) {
      fireEvent.input(field)
      advance(100)
      expect(pose()).toBe('typing')
      expect(vi.getTimerCount()).toBe(1)
    }
    advance(1200)
    expect(pose()).toBe('chibi')
    expect(read).not.toHaveBeenCalled()
    expect(group.textContent).not.toContain('PRIVATE')
    fireEvent.input(field)
    notifyCompanion(scope, 'saved')
    advance(90)
    expect(pose()).toBe('celebrate')
    notifyCompanion(scope, 'invalid')
    advance(90)
    expect(pose()).toBe('question')
    view.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps a single proportion through sleep, peek, reduced motion and visibility changes', () => {
    const tree = (variant: 'chibi' | 'classic', motion = true) => (
      <DeskCompanion mode="floating" variant={variant} motion={motion} />
    )
    const markup = renderToString(tree('chibi'))
    expect(markup).not.toMatch(/data-pose=|\.webp|<img/)
    const view = render(tree('chibi'))
    const pose = () => view.container.querySelector<HTMLElement>('.au-ca')?.dataset.pose
    const click = (name: string) => fireEvent.click(view.getByRole('button', { name }))
    click('打招呼')
    advance(2)
    expect(pose()).toBe('wave')
    click('休眠')
    expect(pose()).toBe('sleep')
    fireEvent.click(view.getAllByRole('button', { name: '唤醒' })[0])
    click('贴边探头')
    expect(pose()).toBe('peek')
    click('恢复悬浮')
    view.rerender(tree('classic'))
    click('打招呼')
    advance(2)
    expect(pose()).toBe('classic')
    click('贴边探头')
    expect(pose()).toBe('classic')
    click('恢复悬浮')
    expect(view.queryByRole('button', { name: /机甲/ })).toBeNull()
    expect(pose()).toBe('classic')
    view.rerender(tree('chibi', false))
    click('打招呼')
    advance(2)
    expect(pose()).toBe('chibi')
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    fireEvent(document, new Event('visibilitychange'))
    expect(pose()).toBe('chibi')
    expect(view.getByRole('group').dataset.paused).toBe('true')
    view.rerender(tree('classic'))
    expect(view.container.querySelector('.au-loie-portrait')).toBeNull()
    hidden.mockReturnValue(false)
    fireEvent(document, new Event('visibilitychange'))
    expect(pose()).toBe('classic')
  })

  it('never grants armor to Spark even when the host requests it during SSR or after mount', () => {
    const changed = vi.fn()
    const tree = (
      <ThemeProvider locale="en-US">
        <DeskCompanion mode="inline" variant="chibi" mecha onMechaChange={changed} />
        <DeskCompanion mode="inline" variant="classic" defaultMecha />
      </ThemeProvider>
    )
    const html = renderToString(tree)
    expect(html).toContain('Spark')
    expect(html).not.toMatch(/Suit up|Remove armor/)
    const view = render(tree)
    const [first, second] = view.getAllByRole('group')
    expect(view.queryByRole('button', { name: /Suit up|Remove armor/ })).toBeNull()
    expect(first.dataset.mecha).toBe('false')
    expect(second.dataset.mecha).toBe('false')
    fireEvent.click(within(first).getByRole('button', { name: 'Say hello' }))
    advance(5)
    expect(first.dataset.action).toBe('wave')
    expect(second.dataset.action).toBe('idle')
    expect(changed).not.toHaveBeenCalled()
  })

  it('offers controlled armor only for the supplied variant and drops it on a skin swap', () => {
    const changed = vi.fn()
    const skin = { name: 'Firefly', chibi: './chibi.png', classic: './classic.png', mecha: './suit.png' }
    const tree = (mecha: boolean, variant: 'chibi' | 'classic') => (
      <DeskCompanion skin={skin} mecha={mecha} variant={variant} onMechaChange={changed} />
    )
    const view = render(tree(false, 'classic'))
    fireEvent.click(view.getByRole('button', { name: '变身机甲' }))
    expect(changed).toHaveBeenCalledWith(true)
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(skin.classic)
    view.rerender(tree(true, 'classic'))
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(skin.mecha)
    fireEvent.click(view.getByRole('button', { name: '解除机甲' }))
    expect(changed).toHaveBeenLastCalledWith(false)
    view.rerender(tree(true, 'chibi'))
    expect(view.queryByRole('button', { name: /机甲/ })).toBeNull()
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(skin.chibi)
    view.rerender(<DeskCompanion mecha />)
    expect(view.queryByRole('button', { name: /机甲/ })).toBeNull()
    expect(view.container.querySelector('.au-ca')?.getAttribute('data-pose')).toBe('classic')
  })
})
