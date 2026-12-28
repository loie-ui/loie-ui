import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { ThemeProvider } from '@loie-ui/react'
import { createWardrobeDirectory, type WardrobeDirectory } from '@loie-ui/wardrobe/directory'
import { CharacterPackError } from '@loie-ui/characters'
import { previewDirectoryRelease } from '@loie-ui/characters/directory'

vi.mock('@loie-ui/characters/directory', () => ({ previewDirectoryRelease: vi.fn() }))

function review() {
  return {
    entries: [
      {
        key: 'studio/pine',
        version: '1.0.2',
        name: ['松', 'Pine'],
        fingerprint: 'a'.repeat(64),
        bytes: 1613,
      },
      {
        key: 'guest/pine',
        version: '1.0.0',
        name: ['松', 'Pine'],
        fingerprint: 'b'.repeat(64),
        bytes: 801,
      },
      {
        key: 'guest/tide',
        version: '1.2.0',
        name: ['潮', 'Tide'],
        fingerprint: 'c'.repeat(64),
        bytes: 28515,
      },
    ],
    revoked: ['d'.repeat(64)],
  }
}
const reader = vi.mocked(previewDirectoryRelease)
beforeEach(() => reader.mockReset())
afterEach(() => cleanup())

describe('Reviewed wardrobe directory', () => {
  it('does not fetch on mount, search or locale changes and disambiguates publishers', () => {
    const records = review()
    const { catalog: Catalog, revokedFingerprints } = createWardrobeDirectory(records)
    const preview = vi.fn()
    const view = (en = false) => (
      <ThemeProvider locale={en ? 'en-US' : 'zh-CN'}>
        <Catalog disabled={false} preview={preview} />
      </ThemeProvider>
    )
    const r = render(view())
    const search = r.getByRole('searchbox')
    fireEvent.change(search, { target: { value: 'ＰＩＮＥ' } })
    expect(r.getAllByRole('button')).toHaveLength(2)
    r.rerender(view(true))
    expect(r.getAllByRole('button', { name: /Preview Pine/ })).toHaveLength(2)
    fireEvent.change(search, { target: { value: '潮' } })
    expect(r.getByText('Tide')).toBeTruthy()
    fireEvent.change(search, { target: { value: 'guest/pine' } })
    expect(r.getByText('guest/pine')).toBeTruthy()
    expect(r.queryByText('studio/pine')).toBeNull()
    expect(preview).not.toHaveBeenCalled()
    expect(reader).not.toHaveBeenCalled()
    records.revoked.length = 0
    expect(revokedFingerprints).toEqual(['d'.repeat(64)])
    expect(Object.isFrozen(revokedFingerprints)).toBe(true)
  })

  it('uses only pinned fields and the active cancellation signal, even after a source mutation', async () => {
    const snapshot = review()
    const entry = snapshot.entries[0]
    const expected = { ...entry }
    Object.assign(entry, { url: 'https://invalid.test/', onPreview: 'untrusted' })
    const { catalog: Catalog } = createWardrobeDirectory(snapshot)
    entry.fingerprint = 'f'.repeat(64)
    entry.name[0] = '修改后的名称'
    const preview = vi.fn()
    const r = render(<Catalog disabled={false} preview={preview} selected={expected.fingerprint} />)
    const trigger = r.getByRole('button', { name: /studio\/pine/ })
    fireEvent.click(trigger)
    expect(preview).toHaveBeenCalledOnce()
    expect(preview.mock.calls[0][1]).toBe(trigger)
    expect(reader).not.toHaveBeenCalled()
    const read = preview.mock.calls[0][0]
    const signal = new AbortController().signal
    const library = { inspectFile: vi.fn() }
    const content = { manifest: { name: ['松', 'Pine'] } }
    reader.mockResolvedValueOnce({ content } as Awaited<ReturnType<typeof previewDirectoryRelease>>)
    await expect(read(library, signal)).resolves.toMatchObject({ content })
    const [target, approved, opts] = reader.mock.calls[0]
    expect(target).toBe(library)
    expect(approved.fingerprint).toBe(expected.fingerprint)
    expect(approved).not.toHaveProperty('url')
    expect(approved).not.toHaveProperty('onPreview')
    expect(opts?.signal).toBe(signal)
    reader.mockResolvedValueOnce({ content: { manifest: { name: ['海', 'Sea'] } } } as Awaited<
      ReturnType<typeof previewDirectoryRelease>
    >)
    await expect(read(library, signal)).rejects.toMatchObject({ code: 'DIRECTORY_CHANGED' })
  })

  it('keeps unknown links and empty catalogs passive', () => {
    const preview = vi.fn()
    const { catalog: Catalog } = createWardrobeDirectory(review())
    const r = render(
      <Catalog disabled={false} preview={preview} selected="https://invalid.test/file.aur" />,
    )
    expect(r.queryByRole('button', { name: /pine/i })).toBeNull()
    fireEvent.click(r.getByRole('button'))
    expect(r.getAllByRole('button')).toHaveLength(3)
    const { catalog: Empty } = createWardrobeDirectory({ entries: [], revoked: [] })
    r.rerender(<Empty disabled={false} preview={preview} />)
    expect(r.getByRole('status')).toBeTruthy()
    expect(preview).not.toHaveBeenCalled()
    expect(reader).not.toHaveBeenCalled()
  })

  it('rejects malformed host snapshots before a caller can make a selection', () => {
    const original = review()
    const item = original.entries[0]
    const cases: unknown[] = [
      null,
      {},
      { entries: [], revoked: undefined },
      { ...original, revoked: [item.fingerprint] },
      { ...original, revoked: ['bad'] },
      { ...original, revoked: [...original.revoked, ...original.revoked] },
      { ...original, entries: [item, item] },
      { ...original, entries: [item, { ...item, key: 'a/b' }] },
      { ...original, entries: Array(65).fill(item) },
      { ...original, entries: Array(1) },
      ...[
        { fingerprint: 'f' },
        { bytes: 1.2 },
        { bytes: 16 * 1024 * 1024 + 1 },
        { bytes: 0 },
        { version: 'latest' },
        { key: 'guest/../pine' },
        { key: 'constructor/a' },
        { name: ['松'] },
        { name: ['<img>', 'Pine'] },
        { name: ['松', '\u202Ewrong'] },
        { name: ['松', 'P'.repeat(37)] },
      ].map((patch) => ({ ...original, entries: [{ ...item, ...patch }] })),
    ]
    for (const value of cases)
      expect(() => createWardrobeDirectory(value as WardrobeDirectory)).toThrow(CharacterPackError)
    expect(reader).not.toHaveBeenCalled()
  })
})

it('keeps the preview trigger and filter available for focus return while a file is being read', () => {
  const { catalog: Catalog } = createWardrobeDirectory(review())
  const preview = vi.fn()
  const tree = (disabled: boolean) => <Catalog preview={preview} disabled={disabled} />
  const ui = render(tree(false))
  const input = ui.getByRole<HTMLInputElement>('searchbox')
  fireEvent.change(input, { target: { value: 'Tide' } })
  const target = ui.getByRole('button')
  fireEvent.click(target)
  ui.rerender(tree(true))
  expect(input.readOnly).toBe(true)
  expect(target.isConnected).toBe(true)
  ui.rerender(tree(false))
  expect(input.readOnly).toBe(false)
  expect(input.value).toBe('Tide')
  expect(ui.getByRole('button')).toBe(target)
})
