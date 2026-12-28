import {
  CharacterPackError,
  MAX_PACK_BYTES,
  decodeCharacterPack,
  fingerprintCharacterPack,
  type CharacterManifest,
} from './index.js'
import { readOwnedCharacterPack } from './wire.js'

export interface CharacterSelection {
  /** A publisher/id key or the host's built-in theme. */
  theme: string | null
  /** Follow the theme, opt out, or keep a separate publisher/id key. */
  companion: 'follow' | 'off' | string
}

export interface CharacterPreview {
  key: string
  fingerprint: string
  content: ReturnType<typeof decodeCharacterPack>
  /** Private copy suitable for exporting. Editing this cannot change the stored bytes. */
  bytes: Uint8Array
  /** The current copy failed validation and the previous one was used. */
  recovered: boolean
}

export interface CharacterSummary {
  key: string
  manifest: CharacterManifest
  fingerprint: string
  bytes: number
  warnings: string[]
  hasCompanion: boolean
  canRollback: boolean
  previousVersion?: string
  /** Present only when the rollback copy was verified. Pin it on confirmation. */
  previousFingerprint?: string
  recovered: boolean
}

export interface SelectionGuard {
  /** Expected digest of each destination. Use null for an empty slot. */
  theme?: string | null
  companion?: string | null
  /** The selection the user saw before changing either slot. */
  previous?: CharacterSelection
}

export interface CharacterInstallOptions {
  /** Select the theme in the same commit, retaining any independent pet preference. */
  apply?: boolean
  /** Digest shown to the user when they previewed this file. */
  expectedFingerprint?: string
  /** Optional optimistic lock on the installed version. null means new installations only. */
  expectedCurrent?: string | null
}

export interface CharacterCollectionOptions {
  /** Memory is private to one instance. Persistent storage requires explicit opt-in. */
  storage?: 'memory' | 'indexeddb'
  /** Use a separate opaque namespace for each account on a shared origin. */
  namespace?: string
  /** Host-supplied SHA-256 digests that may not be previewed, applied or restored.
   * This immutable snapshot never initiates a policy download. */
  revokedFingerprints?: readonly string[]
}

export interface CharacterCollection {
  readonly storage: 'memory' | 'indexeddb'
  inspect(bytes: Uint8Array): Promise<CharacterPreview>
  /** A bounded file preview. Pixels and bytes share this private snapshot,
   * never the stored source. Treat the whole result as read-only. */
  inspectFile(file: Blob): Promise<CharacterPreview>
  install(bytes: Uint8Array, options?: CharacterInstallOptions): Promise<CharacterSummary>
  /** Explicitly copy a memory collection, its backups and optional confirmed install
   * to the same browser namespace. A different browser collection is never replaced.
   * Keep the source until the returned collection has been successfully read. */
  saveToBrowser(pending?: { bytes: Uint8Array } & CharacterInstallOptions): Promise<CharacterCollection>
  /** Scan both lists in one verified snapshot when rendering a management UI. */
  catalog(): Promise<{
    items: CharacterSummary[]
    unavailable: Array<{ key: string; fingerprint: string }>
  }>
  list(): Promise<CharacterSummary[]>
  /** Only identities with no usable copy. Never exposes unverified labels or assets. */
  unavailable(): Promise<Array<{ key: string; fingerprint: string }>>
  removeUnavailable(key: string, expectedFingerprint: string): Promise<boolean>
  get(key: string): Promise<CharacterPreview | undefined>
  /** Pin both versions. Another tab could change the backup and return to the same active revision. */
  rollback(key: string, expectedCurrent?: string, expectedPrevious?: string): Promise<CharacterSummary>
  remove(key: string, expectedCurrent?: string): Promise<boolean>
  /** Optional pins apply to the resolved slots, including a companion in follow mode. */
  select(next: CharacterSelection, expected?: SelectionGuard): Promise<CharacterSelection>
  selection(): Promise<CharacterSelection>
  /** Retain just the theme manifest and, when enabled, one companion snapshot.
   * Its binary views share the same per-call buffer, never the stored copy. */
  current(): Promise<{
    selection: CharacterSelection
    manifest?: CharacterManifest
    companion?: Omit<CharacterPreview, 'bytes'>
  }>
  /** The active look and installed list at one checked catalog revision. */
  view(): Promise<{
    current: Awaited<ReturnType<CharacterCollection['current']>>
    catalog: Awaited<ReturnType<CharacterCollection['catalog']>>
  }>
  resolve(): Promise<{
    selection: CharacterSelection
    theme?: CharacterPreview
    companion?: CharacterPreview
  }>
  close(): void
}

export type CharacterCollectionErrorCode =
  | 'STORAGE_UNAVAILABLE'
  | 'STORAGE_INVALID'
  | 'BROWSER_CONFLICT'
  | 'LIMIT'
  | 'STALE'
  | 'VERSION_CONFLICT'
  | 'DOWNGRADE'
  | 'NOT_FOUND'
  | 'NO_COMPANION'
  | 'NO_ROLLBACK'
  | 'REVOKED'
  | 'CLOSED'

export class CharacterCollectionError extends Error {
  constructor(readonly code: CharacterCollectionErrorCode) {
    super(code)
    this.name = 'CharacterCollectionError'
  }
}

// Store only version references in the index. Bytes are immutable values, fetched
// one at a time and rechecked even when they came from our own IndexedDB.
type Copy = { fingerprint: string; size: number; version: string }
type Entry = { key: string; current: Copy; previous?: Copy }
type Catalog = { revision: number; selected: CharacterSelection; entries: Entry[] }
type Changes = { write?: CharacterPreview; discard?: string[]; initial?: Map<string, Uint8Array> }
type Current = Awaited<ReturnType<CharacterCollection['current']>>
type Listing = Awaited<ReturnType<CharacterCollection['catalog']>>
const INDEX = 'catalog'
const STORE = 'versions'
const MAX_ENTRIES = 32
const MAX_BYTES = 64 * 1024 * 1024
const error = (code: CharacterCollectionErrorCode) => new CharacterCollectionError(code)
function ownedKey(key: unknown): key is string {
  if (typeof key !== 'string' || key.length > 97) return false
  const parts = key.split('/')
  return (
    parts.length === 2 &&
    parts.every(
      (part) =>
        part.length <= 48 &&
        part !== 'constructor' &&
        part !== 'prototype' &&
        /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(part),
    )
  )
}

function validCopy(value: Copy) {
  return (
    value &&
    typeof value.fingerprint === 'string' &&
    /^[a-f0-9]{64}$/.test(value.fingerprint) &&
    Number.isSafeInteger(value.size) &&
    value.size > 0 &&
    value.size <= MAX_PACK_BYTES &&
    typeof value.version === 'string' &&
    /^\d{1,9}\.\d{1,9}\.\d{1,9}$/.test(value.version)
  )
}

function checkCatalog(raw: unknown): Catalog {
  if (raw === undefined)
    return { revision: 0, selected: { theme: null, companion: 'follow' }, entries: [] }
  const catalog = raw as Catalog
  if (
    !catalog ||
    !Number.isSafeInteger(catalog.revision) ||
    catalog.revision < 1 ||
    catalog.revision === Number.MAX_SAFE_INTEGER ||
    !Array.isArray(catalog.entries) ||
    !catalog.selected ||
    catalog.entries.length > MAX_ENTRIES
  )
    throw error('STORAGE_INVALID')
  const { theme, companion } = catalog.selected
  if (
    !(theme === null || ownedKey(theme)) ||
    !(companion === 'off' || companion === 'follow' || ownedKey(companion))
  )
    throw error('STORAGE_INVALID')
  const keys = new Set<string>()
  const copies = new Set<string>()
  let total = 0
  for (const item of catalog.entries) {
    if (
      !item ||
      !ownedKey(item.key) ||
      keys.has(item.key) ||
      !item.current ||
      item.current.version === item.previous?.version
    )
      throw error('STORAGE_INVALID')
    keys.add(item.key)
    for (const copy of [item.current, item.previous]) {
      if (copy === undefined) continue
      if (!validCopy(copy) || copies.has(copy.fingerprint)) throw error('STORAGE_INVALID')
      total += copy.size
      copies.add(copy.fingerprint)
    }
  }
  if (total > MAX_BYTES) throw error('STORAGE_INVALID')
  // Never return or persist arbitrary cached metadata as host preferences.
  return { revision: catalog.revision, selected: { theme, companion }, entries: catalog.entries }
}

function checkBudget(s: Catalog) {
  const total = s.entries.reduce((n, item) => n + item.current.size + (item.previous?.size ?? 0), 0)
  if (total > MAX_BYTES || s.entries.length > MAX_ENTRIES) throw error('LIMIT')
}

// Removing the last pack can leave an explicit opt-out in an otherwise
// empty shelf. A transfer may keep that choice, but must never replace it.
function canInitialize(existing: Catalog, desired: Catalog) {
  return (
    !existing.entries.length &&
    existing.selected.theme === null &&
    (existing.selected.companion === 'follow' ||
      (existing.selected.companion === 'off' && desired.selected.companion === 'off'))
  )
}

function sameSelection(a: CharacterSelection, b: CharacterSelection) {
  return a.theme === b.theme && a.companion === b.companion
}

function sameShelf(a: Catalog, b: Catalog) {
  const same = (x?: Copy, y?: Copy) =>
    x?.fingerprint === y?.fingerprint && x?.version === y?.version && x?.size === y?.size
  return (
    sameSelection(a.selected, b.selected) &&
    a.entries.length === b.entries.length &&
    a.entries.every((entry, i) => {
      const other = b.entries[i]
      return (
        entry.key === other.key &&
        same(entry.current, other.current) &&
        same(entry.previous, other.previous)
      )
    })
  )
}

interface Storage {
  read(key: string): Promise<unknown>
  commit(state: Catalog, change: Changes): Promise<boolean>
  close(): void
}

function memory(): Storage & { borrow: Storage['read'] } {
  const map = new Map<string, Catalog | Uint8Array>()
  return {
    async read(key) {
      const data = map.get(key)
      return data instanceof Uint8Array ? data.slice() : data
    },
    // Only the serialized browser transfer can borrow these private buffers.
    // Every read that can escape the collection still receives its own copy.
    borrow: async (key) => map.get(key),
    async commit(state, change) {
      if (change.write) map.set(change.write.fingerprint, change.write.bytes)
      for (const digest of change.discard ?? []) map.delete(digest)
      map.set(INDEX, state)
      return true
    },
    close() {
      map.clear()
    },
  }
}

function storageError(cause?: unknown) {
  if (cause instanceof DOMException && cause.name === 'ConstraintError') return error('BROWSER_CONFLICT')
  return error(
    cause instanceof DOMException && cause.name === 'QuotaExceededError'
      ? 'LIMIT'
      : 'STORAGE_UNAVAILABLE',
  )
}

function persistent(namespace: string): Storage {
  let opening: Promise<IDBDatabase> | undefined
  let closed = false
  const active = new Set<IDBTransaction>()
  function open() {
    if (closed) throw error('CLOSED')
    if (opening) return opening
    const attempt = new Promise<IDBDatabase>((resolve, reject) => {
      let request: IDBOpenDBRequest
      try {
        request = indexedDB.open('aurelia-characters-v1:' + namespace, 1)
      } catch {
        reject(error('STORAGE_UNAVAILABLE'))
        return
      }
      let failed = false
      request.onblocked = request.onerror = () => {
        failed = true
        reject(error('STORAGE_UNAVAILABLE'))
      }
      request.onupgradeneeded = () => {
        if (failed || closed) request.transaction?.abort()
        else request.result.createObjectStore(STORE)
      }
      request.onsuccess = () => {
        const db = request.result
        if (closed || failed) {
          db.close()
          reject(error(closed ? 'CLOSED' : 'STORAGE_UNAVAILABLE'))
          return
        }
        db.onversionchange = () => {
          db.close()
          opening = undefined
        }
        db.onclose = () => {
          opening = undefined
        }
        resolve(db)
      }
    })
    opening = attempt
    // A temporary denial or blocked upgrade must not poison every later retry.
    void attempt.catch(() => {
      if (opening === attempt) opening = undefined
    })
    return attempt
  }

  // Keep all Web Crypto and parsing outside the transaction. In one readwrite
  // operation, compare the generation and either publish the whole new index
  // and its payload, or publish nothing. A stale caller retries from fresh data.
  async function transact<T>(
    key: string,
    mode: IDBTransactionMode,
    work: (store: IDBObjectStore, raw: unknown, records?: number) => T,
    countRecords = false,
  ) {
    const db = await open()
    if (closed) throw error('CLOSED')
    return new Promise<T>((resolve, reject) => {
      let result: T
      let transaction: IDBTransaction
      let failure: CharacterCollectionError | undefined
      try {
        transaction = db.transaction(STORE, mode)
      } catch {
        reject(error('STORAGE_UNAVAILABLE'))
        return
      }
      active.add(transaction)
      transaction.onabort = () => {
        active.delete(transaction)
        reject(closed ? error('CLOSED') : (failure ?? storageError(transaction.error)))
      }
      transaction.oncomplete = () => {
        active.delete(transaction)
        resolve(result)
      }
      const store = transaction.objectStore(STORE)
      // IndexedDB processes requests in order. Check the size in the same
      // write transaction as the index, without reading every stored payload.
      const count = countRecords ? store.count() : undefined
      const request = store.get(key)
      request.onsuccess = () => {
        try {
          result = work(store, request.result, count?.result)
        } catch (cause) {
          failure = cause instanceof CharacterCollectionError ? cause : storageError(cause)
          // close() may have aborted this transaction during the batch.
          // Settle failures at onabort, after all queued writes are discarded.
          if (!closed) transaction.abort()
        }
      }
    })
  }
  return {
    read: (key) => transact(key, 'readonly', (_, raw) => raw),
    commit: (state, change) =>
      transact(
        INDEX,
        'readwrite',
        (store, raw, records) => {
          const previous = checkCatalog(raw)
          if (previous.revision !== state.revision - 1) return false
          if (state.revision === Number.MAX_SAFE_INTEGER) throw error('STORAGE_INVALID')
          if (change.initial) {
            // A blank catalog is not an empty store if orphaned bytes remain.
            if (!canInitialize(previous, state) || records !== (raw === undefined ? 0 : 1))
              throw error('BROWSER_CONFLICT')
            for (const [fingerprint, bytes] of change.initial) store.add(bytes, fingerprint)
          }
          if (change.write) store.put(change.write.bytes, change.write.fingerprint)
          for (const digest of change.discard ?? []) store.delete(digest)
          store.put(state, INDEX)
          return true
        },
        !!change.initial,
      ),
    close() {
      closed = true
      for (const transaction of active) {
        try {
          transaction.abort()
        } catch {
          /* Already committed. Its completion callback is queued. */
        }
      }
      void opening?.then(
        (db) => db.close(),
        () => {},
      )
      opening = undefined
    },
  }
}

function summary(pack: CharacterPreview, previous?: Copy): CharacterSummary {
  const { key, content, fingerprint, recovered } = pack
  return {
    key,
    manifest: content.manifest,
    fingerprint,
    recovered,
    bytes: pack.bytes.byteLength,
    warnings: content.warnings,
    hasCompanion: !!content.assets.chibi,
    canRollback: !!previous,
    previousVersion: previous?.version,
    ...(previous && { previousFingerprint: previous.fingerprint }),
  }
}

function older(version: string, installed: string) {
  const next = version.split('.').map(Number)
  const current = installed.split('.').map(Number)
  for (let i = 0; i < 3; i++) if (next[i] !== current[i]) return next[i] < current[i]
  return false
}

function describe(pack: CharacterPreview): Copy {
  return {
    fingerprint: pack.fingerprint,
    size: pack.bytes.byteLength,
    version: pack.content.manifest.version,
  }
}

function withoutPet(selection: CharacterSelection, key: string) {
  return selection.companion === key ? 'off' : selection.companion
}

export function createCharacterCollection(options: CharacterCollectionOptions = {}): CharacterCollection {
  const { storage = 'memory', namespace = 'default', revokedFingerprints = [] } = options
  if (
    (storage !== 'memory' && storage !== 'indexeddb') ||
    typeof namespace !== 'string' ||
    !namespace.length ||
    namespace.length > 128 ||
    /\p{C}/u.test(namespace) ||
    !Array.isArray(revokedFingerprints) ||
    revokedFingerprints.some((value) => typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value))
  )
    throw error('STORAGE_INVALID')
  const revoked = new Set(revokedFingerprints)
  const session = storage === 'memory' ? memory() : undefined
  const backend = session ?? persistent(namespace)
  let transferring: Storage | undefined
  let closed = false
  let pending = 0
  let tail: Promise<void> = Promise.resolve()
  let releaseTurn: (() => void) | undefined
  function ensureOpen() {
    if (closed) throw error('CLOSED')
  }
  // An in-memory lookup and a native digest can both settle in microtasks.
  // Don't chain several large checksum / pixel scans into one browser task.
  // The queue is serial, so there can only be one pending turn per owner.
  async function yieldForInput(size: number) {
    if (typeof window === 'undefined' || size < 4 * 1024 * 1024) return
    await new Promise<void>((resolve) => {
      const id = window.setTimeout(finish, 0)
      function finish() {
        window.clearTimeout(id)
        releaseTurn = undefined
        resolve()
      }
      releaseTurn = finish
    })
    ensureOpen()
  }
  function enqueue<T>(run: () => Promise<T>): Promise<T> {
    const result = tail.then(() => {
      ensureOpen()
      return run()
    })
    tail = result.then(
      () => {},
      () => {},
    )
    return result
  }

  // Copy before allowing the caller to mutate its input and bound outstanding
  // byte ownership even if multiple files are queued on the same instance.
  async function withCandidate<T>(
    source: Uint8Array,
    fn: (pack: CharacterPreview) => Promise<T>,
    decode = readOwnedCharacterPack,
  ) {
    ensureOpen()
    if (
      !(source instanceof Uint8Array) ||
      !(source.buffer instanceof ArrayBuffer) ||
      source.byteLength > MAX_PACK_BYTES ||
      pending + source.byteLength > 2 * MAX_PACK_BYTES
    )
      throw error('LIMIT')
    return withSnapshot(new Uint8Array(source), fn, decode)
  }
  async function withSnapshot<T>(
    snapshot: Uint8Array | Blob,
    fn: (pack: CharacterPreview) => Promise<T>,
    decode: typeof readOwnedCharacterPack,
  ) {
    const size = snapshot instanceof Uint8Array ? snapshot.byteLength : snapshot.size
    pending += size
    try {
      return await enqueue(async () => {
        const bytes =
          snapshot instanceof Uint8Array ? snapshot : new Uint8Array(await snapshot.arrayBuffer())
        ensureOpen()
        if (bytes.byteLength !== size) throw error('LIMIT')
        const fingerprint = await fingerprintCharacterPack(bytes)
        ensureOpen()
        if (revoked.has(fingerprint)) throw error('REVOKED')
        await yieldForInput(size)
        const content = decode(bytes)
        const { publisher, id } = content.manifest
        return fn({ key: publisher + '/' + id, content, fingerprint, bytes, recovered: false })
      })
    } finally {
      pending -= size
    }
  }

  async function readCopy(
    key: string,
    copy: Copy | undefined,
    recovered = false,
    decode = readOwnedCharacterPack,
    read = backend.read,
  ): Promise<CharacterPreview | undefined> {
    if (!copy || revoked.has(copy.fingerprint)) return
    await yieldForInput(copy.size)
    const bytes = await read(copy.fingerprint)
    if (
      !(bytes instanceof Uint8Array) ||
      !(bytes.buffer instanceof ArrayBuffer) ||
      bytes.byteOffset !== 0 ||
      bytes.buffer.byteLength !== bytes.byteLength ||
      bytes.byteLength !== copy.size ||
      (await fingerprintCharacterPack(bytes)) !== copy.fingerprint
    )
      return
    ensureOpen()
    await yieldForInput(copy.size)
    let content: ReturnType<typeof decodeCharacterPack>
    try {
      content = decode(bytes)
    } catch (cause) {
      if (cause instanceof CharacterPackError) return
      throw cause
    }
    const { publisher, id, version } = content.manifest
    if (key !== publisher + '/' + id || version !== copy.version) return
    return { key, content, fingerprint: copy.fingerprint, bytes, recovered }
  }
  async function load(item?: Entry, decode = readOwnedCharacterPack) {
    if (item)
      return (
        (await readCopy(item.key, item.current, false, decode)) ??
        readCopy(item.key, item.previous, true, decode)
      )
  }

  // Instance calls run in order. Other tabs may commit while we check a
  // snapshot. Never expose a mixture of two generations or overwrite a peer.
  async function snapshot<T>(work: (s: Catalog) => Promise<{ value: T; change?: Changes }>) {
    for (let i = 0; i < 10; i++) {
      ensureOpen()
      const s = checkCatalog(await backend.read(INDEX))
      const { value, change } = await work(s)
      ensureOpen()
      if (change) {
        checkBudget(s)
        if (await backend.commit({ ...s, revision: s.revision + 1 }, change)) return value
      } else if (storage === 'memory' || s.revision === checkCatalog(await backend.read(INDEX)).revision)
        return value
    }
    throw error('STALE')
  }
  async function resolveSlots(
    s: Catalog,
    selected: CharacterSelection,
    expected?: SelectionGuard,
    decode = readOwnedCharacterPack,
  ) {
    const theme =
      selected.theme === null
        ? undefined
        : await load(
            s.entries.find((e) => e.key === selected.theme),
            decode,
          )
    if (expected?.theme !== undefined && expected.theme !== (theme?.fingerprint ?? null))
      throw error('STALE')
    if (expected && selected.theme !== null && !theme) throw error('NOT_FOUND')
    const explicit = selected.companion !== 'follow' && selected.companion !== 'off'
    const pet =
      selected.companion === 'off'
        ? undefined
        : !explicit || selected.companion === theme?.key
          ? theme
          : await load(
              s.entries.find((e) => e.key === selected.companion),
              decode,
            )
    const companion = pet?.content.assets.chibi ? pet : undefined
    if (expected?.companion !== undefined && expected.companion !== (companion?.fingerprint ?? null))
      throw error('STALE')
    if (expected && explicit && !pet) throw error('NOT_FOUND')
    if (expected && explicit && !companion) throw error('NO_COMPANION')
    const selection: CharacterSelection = {
      theme: theme?.key ?? null,
      companion: explicit && !companion ? 'off' : selected.companion,
    }
    return { selection, theme, companion }
  }
  // Only public methods returning both bytes and content need independent
  // buffers. Other reads share views within their private per-call snapshot.
  const resolve = (decode: typeof decodeCharacterPack) =>
    enqueue(() =>
      snapshot(async (s) => ({ value: await resolveSlots(s, s.selected, undefined, decode) })),
    )
  function display({ selection, theme, companion }: Awaited<ReturnType<typeof resolveSlots>>): Current {
    return {
      selection,
      manifest: theme?.content.manifest,
      companion: companion && {
        key: companion.key,
        content: companion.content,
        fingerprint: companion.fingerprint,
        recovered: companion.recovered,
      },
    }
  }
  async function catalogOf(s: Catalog, active?: Map<string, CharacterSummary>): Promise<Listing> {
    const items: CharacterSummary[] = []
    const unavailable: Array<{ key: string; fingerprint: string }> = []
    for (const entry of s.entries) {
      // Release the active payload before checking a potentially large
      // rollback copy. The summary contains no binary views.
      const current = active?.get(entry.key) ?? (await load(entry).then((pack) => pack && summary(pack)))
      if (!current) {
        unavailable.push({ key: entry.key, fingerprint: entry.current.fingerprint })
        continue
      }
      if (!current.recovered && entry.previous && (await readCopy(entry.key, entry.previous))) {
        current.canRollback = true
        current.previousVersion = entry.previous.version
        current.previousFingerprint = entry.previous.fingerprint
      }
      items.push(current)
    }
    return { items, unavailable }
  }
  const catalog = () => enqueue(() => snapshot(async (s) => ({ value: await catalogOf(s) })))
  // Keep the two selected summaries across the scan, never a second copy
  // of the active portrait or the palette's unused animation buffers.
  const view = () =>
    enqueue(() =>
      snapshot(async (s) => {
        const active = new Map<string, CharacterSummary>()
        const current = await resolveSlots(s, s.selected).then((slots) => {
          if (slots.theme) active.set(slots.theme.key, summary(slots.theme))
          if (slots.companion && slots.companion !== slots.theme)
            active.set(slots.companion.key, summary(slots.companion))
          return display(slots)
        })
        return { value: { current, catalog: await catalogOf(s, active) } }
      }),
    )
  const remove = (key: string, expectedCurrent?: string, unavailable = false) =>
    enqueue(() =>
      snapshot(async (s) => {
        const item = s.entries.find((e) => e.key === key)
        if (!item) return { value: false }
        // Check both copies again inside the optimistic transaction. A repair
        // can publish the same digest from another tab in the meantime.
        if (unavailable) {
          if (expectedCurrent !== item.current.fingerprint || (await load(item))) throw error('STALE')
        } else if (expectedCurrent !== undefined && expectedCurrent !== (await load(item))?.fingerprint)
          throw error('STALE')
        s.entries = s.entries.filter((e) => e.key !== key)
        if (s.selected.theme === key) s.selected.theme = null
        s.selected.companion = withoutPet(s.selected, key)
        const discard = [item.current.fingerprint]
        if (item.previous) discard.push(item.previous.fingerprint)
        return { value: true, change: { discard } }
      }),
    )

  function withConfirmed<T>(
    bytes: Uint8Array,
    { apply, expectedCurrent, expectedFingerprint }: CharacterInstallOptions,
    act: (pack: CharacterPreview, options: CharacterInstallOptions) => Promise<T>,
  ) {
    return withCandidate(bytes, async (pack) => {
      if (expectedFingerprint !== undefined && expectedFingerprint !== pack.fingerprint)
        throw error('STALE')
      return act(pack, { apply, expectedCurrent })
    })
  }

  // Mutate only the detached catalog supplied by the caller. A pending
  // transfer and an ordinary install follow the same version and pin rules.
  async function planInstall(
    s: Catalog,
    pack: CharacterPreview,
    { apply = false, expectedCurrent }: CharacterInstallOptions,
  ): Promise<{ value: CharacterSummary; change?: Changes }> {
    const { key } = pack
    const item = s.entries.find((e) => e.key === key)
    const incoming = describe(pack)
    const current = await load(item)
    if (expectedCurrent !== undefined && expectedCurrent !== (current?.fingerprint ?? null))
      throw error('STALE')
    for (const ref of [item?.current, item?.previous]) {
      if (!ref) continue
      if (ref.version === incoming.version && ref.fingerprint !== pack.fingerprint)
        throw error('VERSION_CONFLICT')
    }
    if (current && older(incoming.version, current.content.manifest.version)) throw error('DOWNGRADE')
    const unchanged = current && !current.recovered && current.fingerprint === pack.fingerprint
    if (unchanged && item) {
      // An identical install must not reorder the shelf, rotate a backup
      // or perform a needless write (which can itself fail at quota).
      const backup = await readCopy(key, item.previous)
      const value = summary(current, backup ? item.previous : undefined)
      if (!apply || s.selected.theme === key) return { value }
      s.selected.theme = key
      return { value, change: {} }
    }
    const previous = current && current.fingerprint !== pack.fingerprint ? describe(current) : undefined
    const discard = [item?.current, item?.previous].flatMap((ref) =>
      ref && ref.fingerprint !== incoming.fingerprint && ref.fingerprint !== previous?.fingerprint
        ? [ref.fingerprint]
        : [],
    )
    const next = { key, current: incoming, previous }
    s.entries = item ? s.entries.map((entry) => (entry === item ? next : entry)) : [...s.entries, next]
    if (apply) s.selected.theme = key
    if (!pack.content.assets.chibi) s.selected.companion = withoutPet(s.selected, key)
    return { value: summary(pack, previous), change: { write: pack, discard } }
  }

  async function transfer(
    session: ReturnType<typeof memory>,
    confirmed?: CharacterPreview,
    options: CharacterInstallOptions = {},
  ) {
    // checkCatalog clones the selection. planInstall replaces the entries
    // array without mutating the source entries or rotating its backups.
    const desired = checkCatalog(await session.read(INDEX))
    if (confirmed) await planInstall(desired, confirmed, options)
    checkBudget(desired)
    const initial = new Map<string, Uint8Array>()
    for (const entry of desired.entries) {
      for (const copy of [entry.current, entry.previous]) {
        if (!copy) continue
        const pack =
          confirmed?.fingerprint === copy.fingerprint
            ? confirmed
            : await readCopy(entry.key, copy, false, readOwnedCharacterPack, session.borrow)
        ensureOpen()
        if (!pack) throw error('STORAGE_INVALID')
        initial.set(copy.fingerprint, pack.bytes)
      }
    }

    ensureOpen()
    const destination = persistent(namespace)
    transferring = destination
    try {
      let existing = checkCatalog(await destination.read(INDEX))
      ensureOpen()
      // Validate before opening the write transaction. Its only work is a
      // revision check followed by the synchronous requests for all bytes
      // and the catalog. No partially installed collection becomes visible.
      if (canInitialize(existing, desired) && (!existing.revision || !sameShelf(desired, existing))) {
        const written = await destination.commit(
          { ...desired, revision: existing.revision + 1 },
          { initial },
        )
        if (written) return browserCollection()
        // A competing tab committed after our first read. Only an identical
        // save can succeed now. Never retry a write against the newer shelf.
        existing = checkCatalog(await destination.read(INDEX))
      }
      if (!sameShelf(desired, existing)) throw error('BROWSER_CONFLICT')
      // A matching index alone cannot vouch for the actual assets. A retry
      // must verify each version, including the backup, without repairing it.
      for (const entry of existing.entries) {
        for (const copy of [entry.current, entry.previous]) {
          if (copy && !(await readCopy(entry.key, copy, false, readOwnedCharacterPack, destination.read)))
            throw error('BROWSER_CONFLICT')
        }
      }
      const latest = checkCatalog(await destination.read(INDEX))
      ensureOpen()
      if (latest.revision !== existing.revision || !sameShelf(desired, latest))
        throw error('BROWSER_CONFLICT')
      return browserCollection()
    } finally {
      transferring = undefined
      destination.close()
    }
  }

  // Return a separate lazy owner as soon as the transaction has committed.
  // A later read error cannot turn a successful write into a failed save.
  function browserCollection() {
    return createCharacterCollection({
      storage: 'indexeddb',
      namespace,
      revokedFingerprints: [...revoked],
    })
  }
  async function saveToBrowser(pending?: { bytes: Uint8Array } & CharacterInstallOptions) {
    ensureOpen()
    if (!session) throw error('STORAGE_INVALID')
    if (pending === undefined) return enqueue(() => transfer(session))
    if (!pending || typeof pending !== 'object') throw error('STORAGE_INVALID')
    return withConfirmed(pending.bytes, pending, (pack, pins) => transfer(session, pack, pins))
  }

  return {
    storage,
    inspect: (bytes) => withCandidate(bytes, async (pack) => pack, decodeCharacterPack),
    async inspectFile(file) {
      ensureOpen()
      if (typeof Blob !== 'function' || !(file instanceof Blob)) throw error('LIMIT')
      // Use the platform's own bounded slice, not properties or methods
      // supplied by the caller. Reserve the budget before allocating a buffer.
      const snapshot = Blob.prototype.slice.call(file, 0, MAX_PACK_BYTES + 1)
      if (!snapshot.size || snapshot.size > MAX_PACK_BYTES)
        throw new CharacterPackError('SIZE', 'file', 'Expected a nonempty file of up to 16 MiB')
      if (pending + snapshot.size > 2 * MAX_PACK_BYTES) throw error('LIMIT')
      return withSnapshot(snapshot, async (pack) => pack, readOwnedCharacterPack)
    },
    install(bytes, opts = {}) {
      return withConfirmed(bytes, opts, (pack, pins) => snapshot((s) => planInstall(s, pack, pins)))
    },
    saveToBrowser,
    view,
    catalog,
    list: async () => (await catalog()).items,
    unavailable: async () => (await catalog()).unavailable,
    get: (key) =>
      enqueue(() =>
        snapshot(async (s) => ({
          value: await load(
            s.entries.find((e) => e.key === key),
            decodeCharacterPack,
          ),
        })),
      ),
    rollback: (key, expectedCurrent, expectedPrevious) =>
      enqueue(() =>
        snapshot(async (s) => {
          const item = s.entries.find((e) => e.key === key)
          if (!item) throw error('NOT_FOUND')
          const current = await readCopy(key, item.current)
          if (expectedCurrent !== undefined && expectedCurrent !== current?.fingerprint)
            throw error('STALE')
          const previous = await readCopy(key, item.previous)
          if (expectedPrevious !== undefined && expectedPrevious !== previous?.fingerprint)
            throw error('STALE')
          if (!previous) throw error('NO_ROLLBACK')
          const discard = current ? [] : [item.current.fingerprint]
          const replacement = {
            key,
            current: describe(previous),
            previous: current ? item.current : undefined,
          }
          s.entries = s.entries.map((e) => (e.key === key ? replacement : e))
          if (!previous.content.assets.chibi) s.selected.companion = withoutPet(s.selected, key)
          return { value: summary(previous, replacement.previous), change: { discard } }
        }),
      ),
    remove: (key, expected) => remove(key, expected),
    removeUnavailable: (key, expected) => remove(key, expected, true),
    select(next, expected = {}) {
      const desired = { theme: next.theme, companion: next.companion }
      const guard = { theme: expected.theme, companion: expected.companion }
      const previous = expected.previous && {
        theme: expected.previous.theme,
        companion: expected.previous.companion,
      }
      return enqueue(() =>
        snapshot(async (s) => {
          if (previous && !sameSelection(previous, s.selected)) {
            // An unavailable pack can leave a stored key behind. Check the
            // same null/off fallback the user actually saw in view().
            const active = await resolveSlots(s, s.selected)
            if (!sameSelection(previous, active.selection)) throw error('STALE')
          }
          const { selection } = await resolveSlots(s, desired, guard)
          s.selected = selection
          return { value: { ...selection }, change: {} }
        }),
      )
    },
    selection: async () => (await resolve(readOwnedCharacterPack)).selection,
    current: () => resolve(readOwnedCharacterPack).then(display),
    resolve: () => resolve(decodeCharacterPack),
    close() {
      closed = true
      releaseTurn?.()
      transferring?.close()
      backend.close()
    },
  }
}
