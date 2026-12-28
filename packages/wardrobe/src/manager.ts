import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { defaultCompanionVariant, type CompanionVariant } from '@loie-ui/react'
import { CharacterPackError } from '@loie-ui/characters'
import {
  createCharacterCollection,
  CharacterCollectionError,
  type CharacterCollection,
  type CharacterPreview,
  type CharacterSummary,
} from '@loie-ui/characters/collection'
import { toCharacterSkin, themeFromManifest } from '@loie-ui/characters/theme'
import type { CharacterWardrobeProps } from './types'

type Resolved = Awaited<ReturnType<CharacterCollection['current']>>
export type UnavailablePack = { key: string; fingerprint: string }
const empty: Resolved = { selection: { theme: null, companion: 'follow' } }
type Storage = 'memory' | 'indexeddb'
type ShelfView = Awaited<ReturnType<CharacterCollection['view']>>
type ShelfState = 'loading' | 'ready' | { error: string }
function problemCode(error: unknown) {
  return error instanceof CharacterPackError || error instanceof CharacterCollectionError
    ? error.code
    : 'FILE'
}
const storagePreference = (storageKey: string): Storage => {
  try {
    return localStorage.getItem(storageKey) === 'yes' ? 'indexeddb' : 'memory'
  } catch {
    return 'memory'
  }
}

export function useWardrobe(props: CharacterWardrobeProps, locale: string) {
  const { namespace, preferenceKey, revokedFingerprints, onApply, open, resetKey: reset } = props
  const storageKey = preferenceKey ?? 'loie.wardrobe.v1:' + namespace
  // The wrapper remounts only this controller when the host identity or
  // revocation policy changes. Keep callbacks out of the collection lifetime.
  const [createShelf] = useState(() => {
    const revoked = revokedFingerprints?.slice()
    return (storage: Storage) =>
      createCharacterCollection({ storage, namespace, revokedFingerprints: revoked })
  })
  const notify = useRef(onApply)
  useEffect(() => {
    notify.current = onApply
  }, [onApply])
  const [items, setItems] = useState<CharacterSummary[]>([])
  const [unavailable, setUnavailable] = useState<UnavailablePack[]>([])
  const [applied, setApplied] = useState<Resolved>(empty)
  const [candidate, setCandidate] = useState<CharacterPreview>()
  const [origin, setOrigin] = useState<'local' | 'sample' | 'file' | 'directory'>('file')
  const [storage, setStorage] = useState<Storage>('memory')
  const [savePreview, setSavePreview] = useState(false)
  const [preferenceFailed, setPreferenceFailed] = useState(false)
  // A durable transfer can finish before its first read. Keep the current
  // appearance and the memory collection alive while that read is retried.
  const committed = useRef<CharacterCollection | null>(null)
  const switching = useRef(false)
  const [busy, setBusy] = useState(false)
  const [needsRefresh, setNeedsRefresh] = useState(false)
  // A preview can fail (or be cancelled) while the installed list is still
  // unknown. Only a successful read of this store can establish that it is empty.
  const [shelf, setShelf] = useState<ShelfState>('loading')
  const readId = useRef(0)
  const [problem, setProblem] = useState('')
  // A fallback for one legacy pack must never become a preference for the next.
  const [preferredVariant, setPetSize] = useState<CompanionVariant>()
  const activePet = applied.companion?.content
  const companion = useMemo(() => activePet && toCharacterSkin(activePet, locale), [activePet, locale])
  const petSize = preferredVariant ?? defaultCompanionVariant(companion)
  const [permission, allowMotion] = useState<string>()
  const [playing, setPlaying] = useState<string>()
  const owner = useRef<CharacterCollection | null>(null)
  const serial = useRef(0)
  const inspecting = useRef(0)
  const fetching = useRef<AbortController | null>(null)
  const [preparing, setPreparing] = useState(false)
  const resetCount = useRef(reset)
  const firstRender = useRef(true)
  const cancel = useCallback(() => {
    inspecting.current++
    if (fetching.current) {
      serial.current++
      fetching.current.abort()
      fetching.current = null
      setPreparing(false)
      setBusy(false)
    }
    setPlaying(undefined)
    setSavePreview(false)
    setCandidate(undefined)
    setProblem('')
  }, [])
  const publish = useCallback(({ current, catalog }: ShelfView) => {
    // Consent survives a palette change, not the removal of an installed
    // version. Rolling back twice must not revive a superseded grant.
    allowMotion((granted) =>
      granted && catalog.items.some((item) => item.fingerprint === granted) ? granted : undefined,
    )
    setApplied(current)
    setItems(catalog.items)
    setUnavailable(catalog.unavailable)
    setShelf('ready')
    setNeedsRefresh(false)
  }, [])
  const refresh = useCallback(
    async (repo: CharacterCollection) => {
      const id = ++readId.current
      const active = () => owner.current === repo && id === readId.current
      try {
        const view = await repo.view()
        if (active()) publish(view)
      } catch (error) {
        if (!active()) return
        const cause =
          error instanceof CharacterPackError && error.code === 'CRYPTO'
            ? new CharacterPackError('INSTALLED_UNVERIFIED', 'storage', 'Cannot verify installed packs')
            : error
        setShelf({ error: problemCode(cause) })
        throw cause
      }
    },
    [publish],
  )
  const run = useCallback(
    async (job: (repo: CharacterCollection) => Promise<void | boolean>) => {
      const repo = owner.current
      if (!repo) return false
      const id = ++serial.current
      setBusy(true)
      setProblem('')
      try {
        const ok = await job(repo)
        return ok !== false && owner.current !== null && serial.current === id
      } catch (e) {
        if (owner.current === repo && serial.current === id) {
          setProblem(problemCode(e))
          if (!committed.current && e instanceof CharacterCollectionError && e.code === 'STALE') {
            // Another page may have changed both the installed versions and
            // the active look. Publish one verified view, or lock the controls
            // until a retry succeeds. Never retry the original write here.
            inspecting.current++
            setPlaying(undefined)
            setSavePreview(false)
            setCandidate(undefined)
            await refresh(repo).catch(() => {
              // refresh has already recorded the separate read failure.
            })
          }
        }
        return false
      } finally {
        if (owner.current && serial.current === id) setBusy(false)
      }
    },
    [refresh],
  )
  // A successful write is already durable when the following read starts.
  // Never ask the user to repeat that write if only the read failed.
  const afterWrite = useCallback(
    async (repo: CharacterCollection) => {
      try {
        await refresh(repo)
      } catch (error) {
        if (owner.current === repo) {
          setNeedsRefresh(true)
          setCandidate(undefined)
          setPlaying(undefined)
        }
        throw error
      }
    },
    [refresh],
  )
  useEffect(() => {
    const initialStorage = storagePreference(storageKey)
    owner.current = createShelf(initialStorage)
    setStorage(initialStorage)
    setShelf('loading')
    void run(refresh)
    return () => {
      fetching.current?.abort()
      owner.current?.close()
      committed.current?.close()
      owner.current = null
      committed.current = null
    }
  }, [createShelf, storageKey, run, refresh])

  // This small flag controls automatic reopening. It is not proof that a
  // browser write succeeded, and a failed flag write never erases the data.
  function remember(next: Storage) {
    try {
      if (next === 'indexeddb') localStorage.setItem(storageKey, 'yes')
      else localStorage.removeItem(storageKey)
      setPreferenceFailed(false)
      return true
    } catch {
      setPreferenceFailed(true)
      return false
    }
  }
  async function adopt(source: CharacterCollection, target: CharacterCollection) {
    try {
      // The new session is empty, but changing storage does not grant
      // permission to show the next pack's companion.
      if (target.storage === 'memory' && applied.selection.companion === 'off')
        await target.select({ theme: null, companion: 'off' })
      const view = await target.view()
      if (owner.current !== source) return false
      ++readId.current
      owner.current = target
      committed.current = null
      setStorage(target.storage)
      publish(view)
      source.close()
      return remember(target.storage)
    } catch (e) {
      if (owner.current === source && committed.current === target) {
        setNeedsRefresh(true)
        setShelf({ error: problemCode(e) })
      }
      throw e
    } finally {
      if (owner.current !== target && committed.current !== target) target.close()
    }
  }
  async function transfer(source: CharacterCollection, includePreview: boolean) {
    if (switching.current || committed.current) return false
    switching.current = true
    try {
      const target = await source.saveToBrowser(
        includePreview && candidate
          ? {
              bytes: candidate.bytes,
              apply: true,
              expectedFingerprint: candidate.fingerprint,
              expectedCurrent: current?.fingerprint ?? null,
            }
          : undefined,
      )
      if (owner.current !== source) {
        target.close()
        return false
      }
      committed.current = target
      setCandidate(undefined)
      setPlaying(undefined)
      setSavePreview(false)
      return await adopt(source, target)
    } finally {
      switching.current = false
    }
  }
  function retry() {
    const target = committed.current
    return target ? run((repo) => adopt(repo, target)) : run(refresh)
  }

  useEffect(() => {
    const current = applied.manifest
    notify.current({
      pack: current && themeFromManifest(current),
      companion,
      companionMode:
        applied.selection.companion === 'off'
          ? 'off'
          : applied.selection.companion === 'follow'
            ? 'follow'
            : 'pinned',
      companionFingerprint: applied.companion?.fingerprint,
      restoring: shelf === 'loading',
      motion: Boolean(permission && permission === applied.companion?.fingerprint),
      variant: petSize,
    })
  }, [applied, companion, locale, permission, petSize, shelf])
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    if (!open) {
      cancel()
      return
    }
    // The memory shelf belongs exclusively to this instance. Each local
    // mutation already refreshes it. Only the persistent shelf can change
    // in another tab while the drawer is closed.
    if (!switching.current && !committed.current && owner.current?.storage === 'indexeddb')
      void run(refresh)
  }, [open, refresh, run, cancel])
  useEffect(() => {
    if (resetCount.current === reset || busy || needsRefresh || switching.current) return
    resetCount.current = reset
    void run(async (repo) => {
      const previous = await repo.selection()
      if (previous.theme) {
        await repo.select({ ...previous, theme: null }, { previous })
        await afterWrite(repo)
      } else await refresh(repo)
    })
  }, [reset, run, refresh, afterWrite, busy, needsRefresh])

  async function preview(
    source: typeof origin,
    get: (repo: CharacterCollection, signal: AbortSignal) => Promise<CharacterPreview | undefined>,
  ) {
    const request = ++inspecting.current
    fetching.current?.abort()
    const controller = new AbortController()
    fetching.current = controller
    setPreparing(true)
    // Preview permission belongs to this attempt. Cancelling and re-opening
    // the same bytes must not start an animation before a new opt-in.
    setPlaying(undefined)
    setSavePreview(false)
    setCandidate(undefined)
    return run(async (repo) => {
      try {
        const result = await get(repo, controller.signal)
        if (!result) throw new CharacterCollectionError('NOT_FOUND')
        if (owner.current === repo && request === inspecting.current && !controller.signal.aborted) {
          setCandidate(result)
          setOrigin(source)
        }
      } catch (e) {
        if (!controller.signal.aborted) throw e
      } finally {
        if (fetching.current === controller) {
          fetching.current = null
          setPreparing(false)
        }
      }
    })
  }
  const inspectFile = (file: File) => preview('file', (repo) => repo.inspectFile(file))
  const ready = shelf === 'ready'
  const current = ready ? items.find((item) => item.key === candidate?.key) : undefined
  const canChangeStorage =
    ready && !busy && !needsRefresh && !unavailable.length && (storage === 'memory' || !items.length)
  const write = (job: (repo: CharacterCollection) => Promise<void | boolean>) =>
    ready && !busy && !needsRefresh && !switching.current ? run(job) : Promise.resolve(false)
  const install = () =>
    write(async (repo) => {
      if (!candidate) throw new CharacterCollectionError('NOT_FOUND')
      if (savePreview && storage === 'memory') return transfer(repo, true)
      await repo.install(candidate.bytes, {
        apply: true,
        expectedFingerprint: candidate.fingerprint,
        expectedCurrent: current?.fingerprint ?? null,
      })
      await afterWrite(repo)
      setCandidate(undefined)
    })
  const select = (theme: string | null, companion: string) =>
    write(async (repo) => {
      const match = (key: string | null) => items.find((item) => item.key === key)
      const palette = match(theme)
      const buddy = companion === 'follow' ? palette : match(companion)
      await repo.select(
        { theme, companion },
        {
          previous: applied.selection,
          theme: palette?.fingerprint ?? null,
          companion: buddy?.hasCompanion ? buddy.fingerprint : null,
        },
      )
      await afterWrite(repo)
    })
  async function restoreDefault() {
    const ticket = inspecting.current
    const ok = await select(null, 'follow')
    if (ok && inspecting.current === ticket && owner.current) props.onOpenChange(false)
  }
  async function applyPreview(variant: CompanionVariant | undefined, reduced: boolean) {
    if (!candidate) return
    const ticket = inspecting.current
    const { companion } = applied.selection
    const alreadyInstalled = current?.fingerprint === candidate.fingerprint
    const ok = alreadyInstalled && !savePreview ? await select(candidate.key, companion) : await install()
    // A confirmed write can outlive a closed preview. The pack is committed,
    // but the old click cannot grant motion or close the next review.
    if (!ok || inspecting.current !== ticket || !owner.current) return
    if (candidate.content.assets.chibi && (companion === 'follow' || companion === candidate.key)) {
      if (variant) setPetSize(variant)
      if (candidate.content.motion) {
        const allowed = !reduced && playing === candidate.fingerprint
        allowMotion(allowed ? candidate.fingerprint : undefined)
      }
    }
    setPlaying(undefined)
    props.onOpenChange(false)
  }
  const purge = (item: UnavailablePack) =>
    write(async (repo) => {
      await repo.removeUnavailable(item.key, item.fingerprint)
      await afterWrite(repo)
    })
  const change = (item: CharacterSummary, action: 'remove' | 'rollback') =>
    write(async (repo) => {
      if (action === 'rollback') {
        if (!item.previousFingerprint) throw new CharacterCollectionError('STALE')
        await repo.rollback(item.key, item.fingerprint, item.previousFingerprint)
      } else await repo.remove(item.key, item.fingerprint)
      await afterWrite(repo)
      if (candidate?.key === item.key) setCandidate(undefined)
    })
  // An opt-out is a preference even after the last pack is removed. Preserve
  // it with the same non-overwriting transfer used for a populated session.
  function chooseStorage(next: boolean) {
    if (!canChangeStorage || next === (storage === 'indexeddb')) return
    void write(async (source) => {
      if (next && (items.length || applied.selection.companion === 'off')) return transfer(source, false)
      const target = createShelf(next ? 'indexeddb' : 'memory')
      switching.current = true
      try {
        return await adopt(source, target)
      } finally {
        switching.current = false
      }
    })
  }
  return {
    unavailable: ready ? unavailable : [],
    purge,
    petSize,
    preferredVariant,
    setPetSize,
    playing,
    setPlaying,
    permission,
    allowMotion,
    items: ready ? items : [],
    shelf,
    canChangeStorage,
    offerStorage: !!candidate && storage === 'memory' && ready,
    applied,
    candidate,
    origin,
    current,
    storage,
    busy: busy || needsRefresh,
    reading: busy,
    preparing,
    needsRefresh,
    retry,
    preferenceFailed,
    retryPreference: () => remember(storage),
    savePreview,
    setSavePreview,
    problem,
    preview,
    inspectFile,
    restoreDefault,
    applyPreview,
    select,
    change,
    chooseStorage,
    cancel,
  }
}

export type WardrobeManager = ReturnType<typeof useWardrobe>
