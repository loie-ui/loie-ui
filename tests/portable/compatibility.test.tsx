import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { Button, Input, ThemeProvider, useTheme, type ThemePack } from '@loie-ui/react'
import { decodeCharacterPack, encodeCharacterPack } from '@loie-ui/characters'
import { toCharacterTheme } from '@loie-ui/characters/theme'
import frozen from './fixtures/consumer-0.3'
import { samplePack, choices } from '../../site/wardrobe/presets'

afterEach(cleanup)

// This consumer feature was added after the legacy source was frozen. It
// intentionally draws from existing semantic values. No pack has a CSS
// selector, bespoke image, event callback or token for this control.
function ReviewQueue({ retry }: { retry: () => void }) {
  const { tokens, t } = useTheme()
  return (
    <section style={{ color: tokens.text, background: tokens.surface }}>
      <span role="status">{t('等待重试', 'Ready to retry')}</span>
      <Input aria-label="note" defaultValue="A draft" />
      <Button tone="warning" onClick={retry}>
        {t('重试', 'Retry')}
      </Button>
    </section>
  )
}

it('adds a consumer control without changing legacy sources, model bindings or focus', async () => {
  const old = JSON.stringify(frozen)
  const bytes = await samplePack(choices[1])
  const draft = decodeCharacterPack(bytes)
  draft.manifest.optional.push('ornament.future.v2')
  const candidate = decodeCharacterPack(
    encodeCharacterPack({ manifest: draft.manifest, assets: draft.assets }),
  )
  expect(candidate.warnings).toEqual(['ornament.future.v2'])
  const modern = toCharacterTheme(candidate)
  const retry = vi.fn()
  const screen = (pack?: ThemePack, dark = false) => (
    <ThemeProvider theme="amber">
      <ThemeProvider pack={pack} mode={dark ? 'dark' : 'light'} locale={dark ? 'en-US' : 'zh-CN'}>
        <ReviewQueue retry={retry} />
      </ThemeProvider>
    </ThemeProvider>
  )
  const view = render(screen())
  const note = view.getByLabelText('note') as HTMLInputElement
  fireEvent.change(note, { target: { value: 'unsaved' } })
  note.focus()
  note.setSelectionRange(1, 4)
  for (const design of [frozen, modern, frozen])
    for (const dark of [false, true]) {
      view.rerender(screen(design, dark))
      expect(view.getByLabelText('note')).toBe(note)
      expect([note.value, note.selectionStart, note.selectionEnd]).toEqual(['unsaved', 1, 4])
      expect(document.activeElement).toBe(note)
      expect(view.getByRole('status').textContent).toBe(dark ? 'Ready to retry' : '等待重试')
      expect(note.closest('.au-root')?.getAttribute('data-theme')).toBe(design.id)
      expect(view.getByRole('button').getAttribute('data-tone')).toBe('warning')
    }
  expect(retry).not.toHaveBeenCalled()
  fireEvent.click(view.getByRole('button', { name: 'Retry' }))
  expect(retry).toHaveBeenCalledTimes(1)
  expect(JSON.stringify(frozen)).toBe(old)
})
