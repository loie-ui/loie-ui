// Run inside storage-browser.mjs. Its two isolated pages share a disposable
// IndexedDB and synthetic source files. No app or external account is involved.
import assert from 'node:assert/strict'

export async function verifyBrowserSave(a, b) {
  const saved = await a.evaluate(async () => {
    const namespace = 'transfer-shelf'
    const source = window.start({ namespace })
    const old = await source.install(window.sample('a'), { apply: true })
    await source.install(window.sample('b'))
    await source.select({ theme: 'local/a', companion: 'local/b' })
    const next = await source.inspect(window.sample('a', '1.1.0'))
    const pending = {
      bytes: next.bytes,
      apply: true,
      expectedCurrent: old.fingerprint,
      expectedFingerprint: next.fingerprint,
    }
    const transfer = source.saveToBrowser(pending)
    pending.bytes.fill(0)
    pending.expectedCurrent = null
    const target = await transfer
    const original = await source.current()
    const initial = await target.view()
    const retry = await source.saveToBrowser({
      ...pending,
      bytes: window.sample('a', '1.1.0'),
      expectedCurrent: old.fingerprint,
    })
    const { revision } = await window.editStore((store) => store.get('catalog'), namespace)
    retry.close()
    source.close()
    await target.rollback('local/a', next.fingerprint, old.fingerprint)
    const prior = await target.current()
    target.close()
    return {
      source: original.manifest.version,
      version: initial.current.manifest.version,
      selection: initial.current.selection,
      portrait: initial.current.companion.key,
      history: initial.catalog.items[0].previousVersion,
      restored: prior.manifest.version,
      revision,
      preferenceCount: localStorage.length,
    }
  })
  assert.deepEqual(saved, {
    source: '1.0.0',
    version: '1.1.0',
    selection: { theme: 'local/a', companion: 'local/b' },
    portrait: 'local/b',
    history: '1.0.0',
    restored: '1.0.0',
    revision: 1,
    preferenceCount: 0,
  })
  const conflicts = await b.evaluate(async () => {
    const namespace = 'transfer-shelf'
    const db = window.start({ namespace, storage: 'indexeddb' })
    const source = window.start({ namespace })
    const attempt = () =>
      source.saveToBrowser().then(
        (repo) => {
          repo.close()
          return 'saved'
        },
        (e) => e.code,
      )
    const results = []
    await source.install(window.sample('a'), { apply: true })
    results.push(await attempt()) // missing a second identity
    await source.install(window.sample('b'))
    await source.select({ theme: 'local/a', companion: 'local/b' })
    results.push(await attempt()) // identical installed versions, different history
    await source.install(window.sample('a', '1.1.0'))
    await source.rollback('local/a')
    await source.select({ theme: 'local/a', companion: 'off' })
    results.push(await attempt()) // different preference
    await source.select({ theme: 'local/a', companion: 'local/b' })
    results.push(await attempt()) // same selection, all versions and verified bytes
    const raw = await window.editStore((s) => s.get('catalog'), namespace)
    await window.editStore((s) => s.delete(raw.entries[0].previous.fingerprint), namespace)
    results.push(await attempt()) // stale index cannot vouch for missing backup bytes
    const after = await window.editStore((s) => s.get('catalog'), namespace)
    const view = await db.view()
    const sourceView = await source.view()
    const pinned = sourceView.catalog.items[0]
    const rollback = await db
      .rollback(pinned.key, pinned.fingerprint, pinned.previousFingerprint)
      .catch((e) => e.code)
    db.close()
    source.close()
    return {
      results,
      revisions: [raw.revision, after.revision],
      source: sourceView.catalog.items[0].canRollback,
      target: view.catalog.items[0].canRollback,
      backupHidden: !view.catalog.items[0].previousFingerprint,
      rollback,
      pet: view.current.selection.companion,
    }
  })
  assert.deepEqual(conflicts, {
    results: ['BROWSER_CONFLICT', 'BROWSER_CONFLICT', 'BROWSER_CONFLICT', 'saved', 'BROWSER_CONFLICT'],
    revisions: [2, 2],
    source: true,
    target: false,
    backupHidden: true,
    rollback: 'STALE',
    pet: 'local/b',
  })
  console.log(
    'PASS retained versions, isolated source, idempotence, conflicts and damaged browser history',
  )

  const failures = await a.evaluate(async () => {
    const namespace = 'transfer-quota'
    const source = window.start({ namespace })
    await source.install(window.sample('a'), { apply: true })
    const put = IDBObjectStore.prototype.put
    const tx = IDBDatabase.prototype.transaction
    let completed = 0
    const result = {}
    try {
      IDBObjectStore.prototype.put = function (data, key) {
        if (key === 'catalog') throw new DOMException('No space', 'QuotaExceededError')
        return put.call(this, data, key)
      }
      result.quota = await source
        .saveToBrowser({ bytes: window.sample('b'), apply: true })
        .catch((e) => e.code)
      result.keys = await window.editStore((store) => store.getAllKeys(), namespace)
      result.source = (await source.current()).selection.theme
      IDBObjectStore.prototype.put = put
      let failNextRead = false
      IDBDatabase.prototype.transaction = function (...args) {
        if (args[1] === 'readonly' && failNextRead) {
          failNextRead = false
          throw new DOMException('Readback failed', 'InvalidStateError')
        }
        const operation = tx.apply(this, args)
        if (args[1] === 'readwrite')
          operation.addEventListener('complete', () => {
            completed++
            failNextRead = true
          })
        return operation
      }
      const saved = await source.saveToBrowser({ bytes: window.sample('b'), apply: true })
      result.readError = await saved.view().catch((e) => e.code)
      result.current = (await saved.view()).current.selection.theme
      result.writes = completed
      saved.close()
    } finally {
      IDBObjectStore.prototype.put = put
      IDBDatabase.prototype.transaction = tx
      source.close()
    }
    return result
  })
  assert.deepEqual(failures, {
    quota: 'LIMIT',
    keys: [],
    source: 'local/a',
    readError: 'STORAGE_UNAVAILABLE',
    current: 'local/b',
    writes: 1,
  })
  console.log('PASS quota rolls back the entire shelf. Read failure after commit retries only the view')

  const cancelled = await a.evaluate(async () => {
    const namespace = 'transfer-close'
    const source = window.start({ namespace })
    await source.install(window.sample('a'))
    const put = IDBObjectStore.prototype.put
    try {
      IDBObjectStore.prototype.put = function (data, key) {
        const result = put.call(this, data, key)
        if (key === 'catalog') source.close()
        return result
      }
      const result = await source.saveToBrowser().catch((e) => e.code)
      return { result, keys: await window.editStore((s) => s.getAllKeys(), namespace) }
    } finally {
      IDBObjectStore.prototype.put = put
      source.close()
    }
  })
  assert.deepEqual(cancelled, { result: 'CLOSED', keys: [] })

  const race = await Promise.all(
    [a, b].map((page, i) =>
      page.evaluate(
        async (id) => {
          const source = window.start({ namespace: 'transfer-race' })
          try {
            await source.install(window.sample(id), { apply: true })
            const db = await source.saveToBrowser()
            db.close()
            return 'committed'
          } catch (e) {
            return e.code
          } finally {
            source.close()
          }
        },
        i ? 'b' : 'a',
      ),
    ),
  )
  assert.deepEqual(race.sort(), ['BROWSER_CONFLICT', 'committed'])
  const winner = await a.evaluate(async () => {
    const db = window.start({ namespace: 'transfer-race', storage: 'indexeddb' })
    try {
      const { catalog, current } = await db.view()
      return catalog.items.length === 1 && current.companion.fingerprint === catalog.items[0].fingerprint
    } finally {
      db.close()
    }
  })
  assert.equal(winner, true)
  console.log(
    'PASS closing a transfer aborts an active write and competing tabs cannot replace each other',
  )
  await permissionsAndRecovery(a)
  await emptyOptOut(a)
  await peerDuringRead(a, b)
  await largeTransfer(a)
}

async function emptyOptOut(page) {
  const cases = await page.evaluate(async () => {
    const results = []
    for (const mode of ['follow', 'pinned', 'off', 'pending', 'orphan']) {
      const namespace = 'transfer-opt-out-' + mode
      const source = window.start({ namespace })
      const peer = window.start({ namespace, storage: 'indexeddb' })
      let saved
      try {
        const file = window.sample('pet')
        const { key, fingerprint } = await peer.install(file, { apply: true })
        await peer.select({ theme: key, companion: 'off' })
        await peer.remove(key, fingerprint)
        if (mode === 'orphan')
          await window.editStore((s) => s.add(Uint8Array.of(1), fingerprint), namespace)
        const pending = mode === 'pending'
        if (!pending) await source.install(file, { apply: true })
        if (mode !== 'follow')
          await source.select({
            theme: pending ? null : key,
            companion: mode === 'pinned' ? key : 'off',
          })
        const catalog = () => window.editStore((s) => s.get('catalog'), namespace)
        const before = await catalog()
        let status = 'saved'
        try {
          saved = await source.saveToBrowser(
            pending
              ? { bytes: file, expectedCurrent: null, expectedFingerprint: fingerprint, apply: true }
              : undefined,
          )
        } catch (e) {
          status = e.code
        }
        const after = await catalog()
        const { current, catalog: list } = await peer.view()
        results.push([
          mode,
          status,
          after.revision - before.revision,
          list.items.length,
          current.selection.theme,
          current.selection.companion,
          !!current.companion,
        ])
      } finally {
        saved?.close()
        source.close()
        peer.close()
      }
    }
    return results
  })
  assert.deepEqual(cases, [
    ['follow', 'BROWSER_CONFLICT', 0, 0, null, 'off', false],
    ['pinned', 'BROWSER_CONFLICT', 0, 0, null, 'off', false],
    ['off', 'saved', 1, 1, 'local/pet', 'off', false],
    ['pending', 'saved', 1, 1, 'local/pet', 'off', false],
    ['orphan', 'BROWSER_CONFLICT', 0, 0, null, 'off', false],
  ])
  console.log('PASS an empty opted-out shelf accepts only matching opt-outs and no orphan records')
}

async function permissionsAndRecovery(page) {
  const result = await page.evaluate(async () => {
    const namespace = 'transfer-permissions'
    const peer = window.start({ storage: 'indexeddb', namespace })
    const revocation = (await peer.inspect(window.sample('revoked'))).fingerprint
    const source = window.start({ namespace, revokedFingerprints: [revocation] })
    await source.install(window.sample('a'), { apply: true })
    const open = IDBFactory.prototype.open
    const status = {}
    try {
      IDBFactory.prototype.open = () => {
        throw new DOMException('Test only', 'SecurityError')
      }
      status.denied = await source.saveToBrowser().catch((e) => e.code)
      status.deniedRead = await peer.view().catch((e) => e.code)
    } finally {
      IDBFactory.prototype.open = open
    }
    status.recovered = (await peer.view()).catalog.items.length
    const target = await source.saveToBrowser()
    source.close()
    status.revoked = await target.install(window.sample('revoked')).catch((e) => e.code)
    await peer.install(window.sample('revoked'), { apply: true })
    const view = await target.view()
    status.hidden = view.catalog.unavailable.map((p) => p.key)
    status.theme = view.current.selection.theme
    // The stored theme still points at the revoked key. The null fallback
    // shown by view() must remain usable as the guard for a fresh selection.
    const next = await target.select(
      { theme: 'local/a', companion: 'off' },
      { previous: view.current.selection, theme: view.catalog.items[0].fingerprint, companion: null },
    )
    status.reselected = next.theme
    target.close()
    peer.close()
    return status
  })
  assert.deepEqual(result, {
    denied: 'STORAGE_UNAVAILABLE',
    deniedRead: 'STORAGE_UNAVAILABLE',
    recovered: 0,
    revoked: 'REVOKED',
    hidden: ['local/revoked'],
    theme: null,
    reselected: 'local/a',
  })
  const protectedData = await page.evaluate(async () => {
    const namespace = 'transfer-existing'
    const source = window.start({ namespace })
    const peer = window.start({ namespace, storage: 'indexeddb' })
    await source.install(window.sample('a'))
    const { fingerprint } = await source.inspect(window.sample('other'))
    await peer.select({ theme: null, companion: 'off' })
    const optedOut = await source.saveToBrowser().catch((e) => e.code)
    const { companion } = await peer.selection()
    await peer.select({ theme: null, companion: 'follow' })
    await window.editStore((s) => s.add(Uint8Array.of(9), fingerprint), namespace)
    const orphaned = await source.saveToBrowser().then(
      (saved) => {
        saved.close()
        return 'saved'
      },
      (e) => e.code,
    )
    const bytes = await window.editStore((s) => s.get(fingerprint), namespace)
    const entries = (await peer.catalog()).items.length
    source.close()
    peer.close()
    return { optedOut, companion, orphaned, bytes: Array.from(bytes), entries }
  })
  assert.deepEqual(protectedData, {
    optedOut: 'BROWSER_CONFLICT',
    companion: 'off',
    orphaned: 'BROWSER_CONFLICT',
    bytes: [9],
    entries: 0,
  })
  console.log('PASS temporary denial, recovery, revocations and preserving opt-out or orphaned bytes')
}

async function peerDuringRead(a, b) {
  // Keep the first digest in flight while a different tab commits a new
  // version. The reader must restart the entire view at a single revision.
  await a.evaluate(async () => {
    const source = window.start({ namespace: 'transfer-view' })
    await source.install(window.sample('a'), { apply: true })
    const target = await source.saveToBrowser()
    source.close()
    const digest = SubtleCrypto.prototype.digest
    let notify
    const paused = new Promise((resolve) => {
      notify = resolve
    })
    const resume = new Promise((resolve) => {
      window.resumeView = resolve
    })
    SubtleCrypto.prototype.digest = async function (...args) {
      notify()
      await resume
      return digest.apply(this, args)
    }
    window.pendingView = target.view().finally(() => {
      SubtleCrypto.prototype.digest = digest
      target.close()
    })
    await Promise.race([paused, window.pendingView])
  })
  try {
    await b.evaluate(async () => {
      const peer = window.start({ namespace: 'transfer-view', storage: 'indexeddb' })
      try {
        await peer.install(window.sample('a', '1.2.0'))
      } finally {
        peer.close()
      }
    })
  } finally {
    await a.evaluate(() => window.resumeView())
  }
  const versions = await a.evaluate(async () => {
    const { current, catalog } = await window.pendingView
    delete window.resumeView
    delete window.pendingView
    return [current.manifest.version, catalog.items[0].manifest.version, catalog.items[0].previousVersion]
  })
  assert.deepEqual(versions, ['1.2.0', '1.2.0', '1.0.0'])
  console.log('PASS a concurrent upgrade during verification cannot mix two revisions in view()')
}

async function largeTransfer(page) {
  const stats = await page.evaluate(async () => {
    const source = window.start({ namespace: 'transfer-large' })
    const digest = SubtleCrypto.prototype.digest
    let count = 0
    let target
    try {
      for (const id of ['a', 'b', 'c', 'd']) await source.install(window.sample(id, '1.0.0', true, 1024))
      for (const id of ['a', 'b', 'c']) await source.install(window.sample(id, '1.1.0', true, 1024))
      await source.select({ theme: 'local/a', companion: 'local/b' })
      SubtleCrypto.prototype.digest = function (...args) {
        count++
        return digest.apply(this, args)
      }
      const start = performance.now()
      target = await source.saveToBrowser()
      const committed = performance.now()
      const checks = count
      const { current, catalog } = await target.view()
      return {
        saveMs: Math.round(committed - start),
        readMs: Math.round(performance.now() - committed),
        checks,
        viewChecks: count - checks,
        entries: catalog.items.length,
        backups: catalog.items.filter((item) => item.canRollback).length,
        pet: current.companion.key,
      }
    } finally {
      SubtleCrypto.prototype.digest = digest
      source.close()
      target?.close()
    }
  })
  assert.equal(stats.checks, 7)
  assert.equal(
    stats.viewChecks,
    7,
    'Check active assets once per view, without a repeated current() scan',
  )
  assert.equal(stats.entries, 4)
  assert.equal(stats.backups, 3)
  assert.equal(stats.pet, 'local/b')
  console.log('PASS ~56 MiB, including backups. Observed timings in this run only', stats)
}
