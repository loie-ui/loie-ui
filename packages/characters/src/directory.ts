import { CharacterPackError, MAX_PACK_BYTES } from './index.js'
import type { CharacterCollection, CharacterPreview } from './collection.js'

/** An entry pinned by the application build, never taken from a shared URL. */
export interface DirectoryRelease {
  key: string
  version: string
  bytes: number
  fingerprint: string
}

const fail = (code: string) => new CharacterPackError(code, 'directory', 'Directory preview failed')

/** Resolve a reviewed release on this site. No arbitrary host, URL, redirects,
 * cookies, publication, persistence or automatic activation. Call only after
 * an explicit user request. A digest does not authenticate the publisher. */
export async function previewDirectoryRelease(
  library: Pick<CharacterCollection, 'inspectFile'>,
  release: DirectoryRelease,
  options: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<CharacterPreview> {
  const { signal, timeoutMs = 10000 } = options
  const { key, version, bytes, fingerprint } = release
  if (
    typeof fingerprint !== 'string' ||
    !/^[0-9a-f]{64}$/.test(fingerprint) ||
    !Number.isSafeInteger(bytes) ||
    bytes < 1 ||
    bytes > MAX_PACK_BYTES ||
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs < 200 ||
    timeoutMs > 30000
  )
    throw fail('DIRECTORY_ENTRY')
  if (signal?.aborted) throw fail('CANCELLED')
  if (
    typeof window === 'undefined' ||
    !window.isSecureContext ||
    !/^https?:$/.test(window.location.protocol)
  )
    throw fail('DIRECTORY_CONTEXT')
  const address = new URL('./character-packs/' + fingerprint + '.aur', window.location.href)
  if (address.origin !== window.location.origin || address.username || address.password)
    throw fail('DIRECTORY_CONTEXT')
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(cancel, timeoutMs)
  try {
    const result = await fetch(address, {
      method: 'GET',
      credentials: 'omit',
      redirect: 'error',
      mode: 'same-origin',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: controller.signal,
    })
    if (
      result.status !== 200 ||
      !result.body ||
      result.redirected ||
      (result.url && result.url !== address.href)
    )
      throw fail('DIRECTORY_UNAVAILABLE')
    // HTTP compression changes the wire length. Bound the actual decoded
    // stream even if a proxy omits or misreports Content-Length.
    const declared = result.headers.get('Content-Length')
    if (
      declared !== null &&
      (!/^[0-9]+$/.test(declared) ||
        Number(declared) > MAX_PACK_BYTES ||
        (!result.headers.has('Content-Encoding') && Number(declared) !== bytes))
    )
      throw fail('DIRECTORY_LENGTH')
    const payload = new Uint8Array(bytes)
    const reader = result.body.getReader()
    let offset = 0
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (controller.signal.aborted) throw fail('DIRECTORY_TIMEOUT')
        if (done) break
        if (value.byteLength > bytes - offset) throw fail('DIRECTORY_LENGTH')
        payload.set(value, offset)
        offset += value.byteLength
      }
    } finally {
      reader.releaseLock()
    }
    if (offset !== bytes) throw fail('DIRECTORY_LENGTH')
    // A completed network response can still be waiting on a busy local
    // collection. Stop waiting at the same deadline. Inspection cannot
    // install anything and the late result has no reference to the UI.
    if (controller.signal.aborted) throw fail('DIRECTORY_TIMEOUT')
    let stopWaiting: (() => void) | undefined
    const interrupted = new Promise<never>((_, reject) => {
      stopWaiting = () => reject(fail('DIRECTORY_TIMEOUT'))
      controller.signal.addEventListener('abort', stopWaiting, { once: true })
    })
    let candidate: CharacterPreview
    try {
      candidate = await Promise.race([library.inspectFile(new Blob([payload])), interrupted])
    } finally {
      if (stopWaiting) controller.signal.removeEventListener('abort', stopWaiting)
    }
    if (controller.signal.aborted) throw fail('DIRECTORY_TIMEOUT')
    if (
      candidate.fingerprint !== fingerprint ||
      candidate.key !== key ||
      candidate.content.manifest.version !== version
    )
      throw fail('DIRECTORY_CHANGED')
    return candidate
  } catch (e) {
    if (signal?.aborted) throw fail('CANCELLED')
    if (controller.signal.aborted) throw fail('DIRECTORY_TIMEOUT')
    if (e instanceof TypeError) throw fail('DIRECTORY_UNAVAILABLE')
    throw e
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
    controller.abort()
  }
}
