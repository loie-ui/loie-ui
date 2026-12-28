import type { WardrobeSample } from '@loie-ui/wardrobe'
import { CharacterPackError, MAX_PACK_BYTES, fingerprintCharacterPack } from '@loie-ui/characters'

// The optional local preview page contains one inert data block. No package
// is decoded or installed when the site loads, or merely by opening the drawer.
export function localPreview(document: Document): WardrobeSample<Blob>[] {
  if (document.location.protocol !== 'file:') return []
  const source = document.querySelector<HTMLScriptElement>(
    'script#loie-local-pack[type="application/octet-stream"]',
  )
  if (!source) return []
  const { size, fingerprint, zh, en } = source.dataset
  const amount = Number(size)
  const label = (s: string | undefined): s is string =>
    !!s?.trim() && s.length <= 72 && !/[<>\p{C}]/u.test(s)
  if (
    !label(zh) ||
    !label(en) ||
    !Number.isSafeInteger(amount) ||
    amount < 32 ||
    amount > MAX_PACK_BYTES ||
    !fingerprint ||
    !/^[0-9a-f]{64}$/.test(fingerprint)
  )
    return []
  return [
    {
      id: 'local-' + fingerprint,
      source: 'file',
      name: [zh, en],
      async load(signal) {
        function cancelled() {
          if (signal.aborted) throw new CharacterPackError('CANCELLED', 'file', 'Preview cancelled')
        }
        cancelled()
        const text = source.textContent ?? ''
        if (text.length !== Math.ceil(amount / 3) * 4)
          throw new CharacterPackError('DIRECTORY_LENGTH', 'file', 'Incomplete local preview')
        const data = new Uint8Array(amount)
        let offset = 0
        for (let start = 0; start < text.length; start += 32768) {
          if (start && start % (1024 * 1024) === 0) await new Promise<void>((done) => setTimeout(done, 0))
          cancelled()
          const chunk = atob(text.slice(start, start + 32768))
          if (offset + chunk.length > amount)
            throw new CharacterPackError('DIRECTORY_LENGTH', 'file', 'Unexpected size')
          for (let i = 0; i < chunk.length; i++) data[offset++] = chunk.charCodeAt(i)
        }
        cancelled()
        if (offset !== amount || (await fingerprintCharacterPack(data)) !== fingerprint)
          throw new CharacterPackError('DIRECTORY_CHANGED', 'file', 'The local preview has changed')
        cancelled()
        // The file reader can decode its private snapshot in place. The
        // preview then needs only one copy of large motion tables.
        return new Blob([data])
      },
    },
  ]
}
