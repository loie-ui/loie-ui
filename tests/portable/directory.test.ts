// @vitest-environment node
import { describe, it, expect, afterEach, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { createCharacterCollection } from '../../packages/characters/src/collection'
import { previewDirectoryRelease } from '../../packages/characters/src/directory'
import { MAX_PACK_BYTES } from '../../packages/characters/src/index'
import { choices, samplePack } from '../../site/wardrobe/presets'
import { decodeCharacterPack } from '../../packages/characters/src/index'
import { offlineEntries, offlineLimit } from '../../scripts/directory-budget.mjs'

const payload = samplePack(choices[1])
const { manifest } = decodeCharacterPack(payload)
const item = {
  key: manifest.publisher + '/' + manifest.id,
  version: manifest.version,
  fingerprint: createHash('sha256').update(payload).digest('hex'),
  bytes: payload.byteLength,
}
const library = () => createCharacterCollection()
function setup() {
  vi.stubGlobal('window', {
    location: new URL('https://catalog.invalid/demo/index.html?ignore=1#top'),
    isSecureContext: true,
    setTimeout,
    clearTimeout,
  })
  const request = vi.fn(async (_url: URL, _options: RequestInit) => new Response(payload))
  vi.stubGlobal('fetch', request)
  return request
}
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('same-origin catalog reader', () => {
  it('checks the cumulative offline limit before embedding assets and permits online-only entries', () => {
    const a = { ...item, bytes: offlineLimit - 1 },
      b = { ...item, bytes: 1 }
    expect(offlineEntries([a, b])).toEqual([a, b])
    expect(() => offlineEntries([a, b, b])).toThrow(/16 MiB/)
    expect(offlineEntries([a, b, { ...b, offline: false }])).toEqual([a, b])
    expect(() => offlineEntries([{ ...item, bytes: NaN }])).toThrow()
  })
  it('stops waiting if a timeout or user cancellation occurs after download', async () => {
    vi.useFakeTimers()
    setup()
    const repo = library()
    const block = vi.spyOn(repo, 'inspectFile').mockImplementation(() => new Promise(() => {}))
    const due = expect(previewDirectoryRelease(repo, item, { timeoutMs: 300 })).rejects.toMatchObject({
      code: 'DIRECTORY_TIMEOUT',
    })
    await vi.advanceTimersByTimeAsync(308)
    await due
    const ctrl = new AbortController()
    const cancel = expect(
      previewDirectoryRelease(repo, item, { signal: ctrl.signal }),
    ).rejects.toMatchObject({ code: 'CANCELLED' })
    await vi.advanceTimersByTimeAsync(3)
    expect(block).toHaveBeenCalledTimes(2)
    ctrl.abort()
    await cancel
    expect(vi.getTimerCount()).toBe(0)
    expect(await repo.list()).toEqual([])
    repo.close()
  })
  it('does not start downloads during SSR, for malformed pins or for cancelled requests', async () => {
    const repo = library()
    await expect(previewDirectoryRelease(repo, item)).rejects.toMatchObject({ code: 'DIRECTORY_CONTEXT' })
    const request = setup()
    for (const patch of [
      { fingerprint: '../packs' },
      { bytes: MAX_PACK_BYTES + 1 },
      { bytes: 0 },
      { fingerprint: 'F'.repeat(64) },
    ]) {
      await expect(previewDirectoryRelease(repo, { ...item, ...patch })).rejects.toMatchObject({
        code: 'DIRECTORY_ENTRY',
      })
    }
    const signal = AbortSignal.abort()
    await expect(previewDirectoryRelease(repo, item, { signal })).rejects.toMatchObject({
      code: 'CANCELLED',
    })
    await expect(previewDirectoryRelease(repo, item, { timeoutMs: 0 })).rejects.toMatchObject({
      code: 'DIRECTORY_ENTRY',
    })
    vi.stubGlobal('window', {
      location: new URL('https://user:password@catalog.invalid/'),
      isSecureContext: true,
    })
    await expect(previewDirectoryRelease(repo, item)).rejects.toMatchObject({ code: 'DIRECTORY_CONTEXT' })
    expect(request).not.toHaveBeenCalled()
    repo.close()
  })
  it('matches the exact same-origin artifact including its identity and version, never installs', async () => {
    const repo = library(),
      request = setup()
    const entry = { ...item }
    const task = previewDirectoryRelease(repo, entry)
    entry.version = '2.1.0'
    const preview = await task
    expect(preview.key).toBe(item.key)
    expect(preview.fingerprint).toBe(item.fingerprint)
    expect(await repo.list()).toEqual([])
    const [url, options] = request.mock.calls[0]
    expect(url.href).toBe('https://catalog.invalid/demo/character-packs/' + item.fingerprint + '.aur')
    expect(options).toMatchObject({
      credentials: 'omit',
      mode: 'same-origin',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    })
    await expect(previewDirectoryRelease(repo, entry)).rejects.toMatchObject({
      code: 'DIRECTORY_CHANGED',
    })
    await expect(previewDirectoryRelease(repo, { ...item, key: 'other/walnut' })).rejects.toMatchObject({
      code: 'DIRECTORY_CHANGED',
    })
    repo.close()
  })
  it('counts the real stream even without a reliable header and enforces the local revocation policy', async () => {
    const request = setup()
    const repo = createCharacterCollection({ revokedFingerprints: [item.fingerprint] })
    for (const headers of [
      { 'Content-Length': 'abc' },
      { 'Content-Length': '8' },
      { 'Content-Length': String(MAX_PACK_BYTES + 4) },
    ]) {
      request.mockResolvedValueOnce(new Response(payload, { headers }))
      await expect(previewDirectoryRelease(repo, item)).rejects.toMatchObject({
        code: 'DIRECTORY_LENGTH',
      })
    }
    request.mockResolvedValueOnce(
      new Response(payload.subarray(1), {
        headers: { 'Content-Encoding': 'gzip', 'Content-Length': '20' },
      }),
    )
    await expect(previewDirectoryRelease(repo, item)).rejects.toMatchObject({ code: 'DIRECTORY_LENGTH' })
    await expect(previewDirectoryRelease(repo, item)).rejects.toMatchObject({ code: 'REVOKED' })
    expect(await repo.list()).toEqual([])
    repo.close()
  })
  it('distinguishes timeout and cancellation while the reader is waiting, without leaving timers', async () => {
    vi.useFakeTimers()
    const repo = library(),
      request = setup()
    request.mockImplementation(
      async (_url, options) =>
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(payload.subarray(0, 19))
              options.signal?.addEventListener(
                'abort',
                () => controller.error(new DOMException('Stopped', 'AbortError')),
                { once: true },
              )
            },
          }),
        ),
    )
    const timed = expect(previewDirectoryRelease(repo, item, { timeoutMs: 350 })).rejects.toMatchObject({
      code: 'DIRECTORY_TIMEOUT',
    })
    await vi.advanceTimersByTimeAsync(360)
    await timed
    const abort = new AbortController()
    const second = expect(
      previewDirectoryRelease(repo, item, { signal: abort.signal }),
    ).rejects.toMatchObject({ code: 'CANCELLED' })
    await vi.advanceTimersByTimeAsync(1)
    abort.abort()
    await second
    expect(vi.getTimerCount()).toBe(0)
    repo.close()
  })
})
