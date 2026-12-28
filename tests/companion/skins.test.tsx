import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { DeskCompanion, Input, ThemeProvider, notifyCompanion, type CompanionSkin } from '@loie-ui/react'

const sample: CompanionSkin = {
  name: 'Paper boat',
  chibi: './pack/media/boat_1.png',
  classic: './pack/media/boat-2.png',
  mecha: './pack/media/boat-2-armor.png',
  mechaChibi: './pack/media/boat_1_armor.png',
  replies: { hello: 'Hello!', saved: 'Note saved', invalid: 'Check that note' },
  armorReplies: { hello: 'Ready!', saved: 'Note secured' },
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const advance = () =>
  act(() => {
    vi.advanceTimersByTime(100)
  })

describe('Static desk companion skins', () => {
  it.each(['chibi', 'classic'] as const)(
    'selects %s portraits and replies without animating the image',
    (variant) => {
      const form = document.createElement('form')
      const changed = vi.fn()
      const view = render(
        <ThemeProvider locale="en-US">
          <DeskCompanion skin={sample} scope={form} variant={variant} onMechaChange={changed} />
        </ThemeProvider>,
      )
      const group = view.getByRole('group', { name: sample.name })
      const image = () => group.querySelector('img')!
      const initial = image()
      expect(group.dataset.static).toBe('true')
      expect(group.querySelector('.au-ca')).toBeNull()
      expect(initial.getAttribute('src')).toBe(sample[variant])
      expect(initial.draggable).toBe(false)
      fireEvent.click(view.getByRole('button', { name: 'Say hello' }))
      advance()
      expect(group.dataset.action).toBe('idle')
      expect(view.getByText('Hello!')).toBeTruthy()
      notifyCompanion(form, 'saved')
      advance()
      expect(view.getByText('Note saved')).toBeTruthy()
      expect(image()).toBe(initial)
      fireEvent.click(view.getByRole('button', { name: 'Suit up' }))
      expect(changed).toHaveBeenCalledWith(true)
      expect(group.dataset.reaction).toBeUndefined()
      expect(image().getAttribute('src')).toBe(variant === 'chibi' ? sample.mechaChibi : sample.mecha)
      fireEvent.click(view.getByRole('button', { name: 'Say hello' }))
      advance()
      expect(view.getByText('Ready!')).toBeTruthy()
      notifyCompanion(form, 'saved')
      advance()
      expect(view.getByText('Note secured')).toBeTruthy()
      notifyCompanion(form, 'invalid')
      advance()
      expect(view.getByText('Check that note')).toBeTruthy()
      fireEvent.click(view.getByRole('button', { name: 'Remove armor' }))
      expect(changed).toHaveBeenLastCalledWith(false)
      expect(image().getAttribute('src')).toBe(sample[variant])
      notifyCompanion(form, 'disabled')
      advance()
      expect(view.getByText('Unavailable for now')).toBeTruthy()
    },
  )

  it('does not borrow armor from the other variant or enable an invalid or duplicate portrait', () => {
    const view = render(
      <DeskCompanion variant="chibi" skin={{ ...sample, mechaChibi: undefined }} mecha />,
    )
    for (const mechaChibi of [
      undefined,
      './../unsafe.png',
      'https://invalid.example/id.png',
      sample.chibi,
    ]) {
      view.rerender(<DeskCompanion variant="chibi" skin={{ ...sample, mechaChibi }} mecha />)
      const group = view.getByRole('group')
      expect(group.dataset.mecha).toBe('false')
      expect(group.querySelector('img')?.getAttribute('src')).toBe(sample.chibi)
      expect(view.queryByRole('button', { name: /机甲/ })).toBeNull()
    }
    view.rerender(<DeskCompanion skin={{ ...sample, mecha: undefined }} variant="classic" defaultMecha />)
    expect(view.queryByRole('button', { name: /机甲/ })).toBeNull()
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe(sample.classic)
  })

  it('returns keyboard focus to the portrait when the next skin lacks armor', () => {
    const view = render(<DeskCompanion variant="chibi" mode="inline" skin={sample} />)
    const equip = view.getByRole('button', { name: '变身机甲' })
    const portrait = view.getByRole('button', { name: '打招呼' })
    equip.focus()
    expect(document.activeElement).toBe(equip)
    view.rerender(
      <DeskCompanion variant="chibi" mode="inline" skin={{ ...sample, mechaChibi: undefined }} />,
    )
    expect(view.queryByRole('button', { name: '变身机甲' })).toBeNull()
    expect(document.activeElement === portrait).toBe(true)
  })

  it('keeps static art motionless and bounds long replies inside the reserved area', () => {
    const sheet = document.createElement('style')
    sheet.textContent = readFileSync('packages/ui/src/companion/companion.css', 'utf8')
    document.head.append(sheet)
    try {
      const hello = 'This message is much longer than the available space.'.repeat(12)
      const view = render(<DeskCompanion skin={{ ...sample, replies: { hello } }} />)
      const figure = view.getByRole('button', { name: '打招呼' })
      fireEvent.click(figure)
      advance()
      for (const element of [figure, figure.querySelector('img')!]) {
        const properties = getComputedStyle(element)
        expect(properties.animation).toBe('none')
        expect(properties.transition).toBe('none')
        expect(properties.transform).toBe('none')
      }
      const reply = getComputedStyle(view.getByText(hello))
      expect(reply.maxHeight).toBe('2.7em')
      expect(reply.overflow).toBe('hidden')
      expect(reply.pointerEvents).toBe('none')
    } finally {
      sheet.remove()
    }
  })

  it('rejects non-project paths before rendering any image, including during SSR', () => {
    const invalid = [
      '',
      'asset.png',
      '/media/asset.png',
      '//invalid.example/asset.png',
      'https://invalid.example/asset.png',
      'file:///asset.png',
      'data:image/png;base64,AA==',
      'blob:https://invalid.example/id',
      'javascript:alert(0)',
      'C:\\asset.png',
      './a/../asset.png',
      './a/./asset.png',
      './a//asset.png',
      './%2e%2e/a.png',
      './a%2fb.png',
      './a\\b.png',
      './@alias/a.png',
      './~/a.png',
      './a.png?v=1',
      './a.png#x',
      './a.png\n',
      './a\rb.png',
      './a\0b.png',
      './a.svg',
      './image.apng',
      './x.svg.png',
      './image.PNG',
      './a b.png',
      './a" onerror="hello.png',
    ]
    const view = render(<div />)
    for (const chibi of invalid) {
      const element = <DeskCompanion variant="chibi" skin={{ ...sample, chibi }} />
      expect(renderToString(element)).not.toMatch(/<img|<link|au-ca-body/)
      view.rerender(element)
      expect(view.container.querySelector('img, .au-ca')).toBeNull()
      expect(view.getByText('暂无立绘')).toBeTruthy()
      expect(view.queryByRole('button', { name: /机甲/ })).toBeNull()
    }
  })

  it('defers image requests until hydration and blocks a foreign document base', () => {
    const element = <DeskCompanion skin={sample} />
    expect(renderToString(element)).not.toMatch(/<img|<link/)
    const base = document.createElement('base')
    base.href = 'https://invalid.example/'
    document.head.append(base)
    try {
      const view = render(element)
      expect(view.container.querySelector('img')).toBeNull()
      expect(view.getByText('暂无立绘')).toBeTruthy()
    } finally {
      base.remove()
    }
  })

  it('uses a neutral error state, retries a different path and renders only plain text', () => {
    const markup = '<strong>Safe text</strong>'
    const skin = {
      ...sample,
      chibi: './missing.png',
      name: ' ',
      replies: { hello: markup },
      style: { display: 'none' },
      onClick: vi.fn(),
    }
    const view = render(<DeskCompanion variant="chibi" skin={skin} />)
    const group = view.getByRole('group', { name: '桌宠' })
    fireEvent.error(group.querySelector('img')!)
    expect(view.getByText('暂无立绘')).toBeTruthy()
    expect(group.querySelector('img,.au-ca')).toBeNull()
    expect(group.style.display).toBe('')
    fireEvent.click(view.getByRole('button', { name: '打招呼' }))
    advance()
    expect(view.getByText(markup)).toBeTruthy()
    expect(group.querySelector('strong')).toBeNull()
    expect(skin.onClick).not.toHaveBeenCalled()
    view.rerender(<DeskCompanion variant="chibi" skin={sample} />)
    expect(group.querySelector('img')?.getAttribute('src')).toBe(sample.chibi)
    expect(view.queryByText(markup)).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('cancels old feedback on changes but keeps the position, rest and minimized state', () => {
    const scope = document.createElement('form')
    const view = render(<DeskCompanion variant="chibi" mode="floating" skin={sample} scope={scope} />)
    const group = view.getByRole('group')
    const other = { ...sample, name: 'Paper plane', chibi: './plane.png' }
    fireEvent.keyDown(view.getByRole('button', { name: '打招呼' }), { key: 'ArrowLeft' })
    notifyCompanion(scope, 'invalid')
    view.rerender(<DeskCompanion variant="chibi" mode="floating" skin={other} scope={scope} />)
    advance()
    expect(group.dataset.reaction).toBeUndefined()
    expect(group.style.getPropertyValue('--au-pet-x')).toBe('0px')
    notifyCompanion(scope, 'saved')
    view.rerender(<DeskCompanion variant="chibi" mode="floating" skin={{ ...other }} scope={scope} />)
    advance()
    expect(view.getByText('Note saved')).toBeTruthy()
    view.rerender(
      <DeskCompanion
        variant="chibi"
        mode="floating"
        skin={{ ...other, replies: { saved: 'Stored' } }}
        scope={scope}
      />,
    )
    expect(group.dataset.reaction).toBeUndefined()
    fireEvent.click(view.getByRole('button', { name: '休眠' }))
    view.rerender(<DeskCompanion variant="chibi" mode="floating" skin={sample} scope={scope} />)
    notifyCompanion(scope, 'invalid')
    advance()
    expect(group.dataset.action).toBe('sleep')
    expect(group.dataset.reaction).toBeUndefined()
    fireEvent.click(view.getByRole('button', { name: '收起桌宠' }))
    view.rerender(<DeskCompanion variant="chibi" mode="floating" skin={other} scope={scope} />)
    expect(group.querySelector('img')).toBeNull()
    fireEvent.click(view.getByRole('button', { name: '展开桌宠' }))
    expect(group.dataset.action).toBe('sleep')
    expect(group.querySelector('img')?.getAttribute('src')).toBe(other.chibi)
    view.unmount()
    notifyCompanion(scope, 'saved')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('preserves the original artwork, sibling form and focus across top-level and nested swaps', () => {
    function App({ skin }: { skin?: CompanionSkin }) {
      return (
        <ThemeProvider theme="clover" size="small">
          <DeskCompanion mode="inline" skin={skin} />
          <ThemeProvider theme="glowpost" mode="dark" size="large" locale="en-US">
            <Input aria-label="Draft" />
            <DeskCompanion mode="inline" skin={skin} variant="classic" />
          </ThemeProvider>
        </ThemeProvider>
      )
    }
    const view = render(<App />)
    const input = view.getByRole('textbox') as HTMLInputElement
    input.focus()
    fireEvent.change(input, { target: { value: 'Draft note' } })
    input.setSelectionRange(2, 5)
    expect(view.container.querySelectorAll('.au-ca')).toHaveLength(2)
    view.rerender(<App skin={sample} />)
    expect(view.container.querySelectorAll('img')).toHaveLength(2)
    const groups = view.getAllByRole('group', { name: sample.name })
    expect(within(groups[0]).getByRole('button', { name: '休眠' })).toBeTruthy()
    expect(within(groups[1]).getByRole('button', { name: 'Rest' })).toBeTruthy()
    view.rerender(<App />)
    expect(view.getByRole('group', { name: '星点' })).toBeTruthy()
    expect(view.getByRole('group', { name: 'Spark' })).toBeTruthy()
    expect(view.container.querySelectorAll('.au-ca')).toHaveLength(2)
    expect(document.activeElement).toBe(input)
    expect([input.value, input.selectionStart, input.selectionEnd]).toEqual(['Draft note', 2, 5])
  })
})
