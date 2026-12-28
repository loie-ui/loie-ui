// Test real IndexedDB in a temporary browser profile. The synthetic origin is
// fulfilled in-process by Playwright. No server, persistent account or CDP target.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { build, stop } from 'esbuild'
import { chromium } from 'playwright'
import { verifyBrowserSave } from './save-to-browser.mjs'

const bin = process.env.AU_HEADLESS_SHELL
if (bin) assert.match(basename(bin), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
const profile = await mkdtemp(join(tmpdir(), 'au-collection-'))
const url = 'https://aurelia-collection.test/'
function ownedProcesses() {
  if (process.platform === 'win32') return []
  const pairs = execFileSync('ps', ['-axo', 'pid=,ppid='], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .map((line) => line.trim().split(/\s+/).map(Number))
  const owners = new Set([process.pid])
  for (const owner of owners) for (const [pid, parent] of pairs) if (owner === parent) owners.add(pid)
  owners.delete(process.pid)
  return [...owners].filter(alive)
}
function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (cause) {
    if (cause.code === 'ESRCH') return false
    throw cause
  }
}
async function addApplication(page, script) {
  await page.goto(url)
  await page.addScriptTag({ content: script })
  await page.evaluate(() => {
    window.store = window.start({ storage: 'indexeddb', namespace: 'user-a' })
    window.sample = (id, version = '1.0.0', portrait = true, edge = 1) => {
      const palette = (dark) => {
        const paper = dark ? '#10202c' : '#fafafa',
          ink = dark ? '#fafafa' : '#10202c'
        return {
          bg: paper,
          surface: paper,
          soft: paper,
          text: ink,
          muted: ink,
          focus: ink,
          primary: ink,
          'on-primary': paper,
          line: ink,
          accent: ink,
          gold: ink,
          success: dark ? '#a0ffa4' : '#225a2a',
          danger: dark ? '#ffafaa' : '#902011',
        }
      }
      const pixels = new Uint8Array(edge * edge * 4)
      pixels.set([10, 80, 110, 255])
      const image = { width: edge, height: edge, pixels }
      return window.encode({
        manifest: {
          format: 'aurelia.character',
          schema: { major: 1, minor: 0 },
          publisher: 'local',
          id,
          version,
          name: ['窗口', 'Window'],
          author: 'Studio',
          license: 'private-preview',
          required: ['palette.v1'],
          optional: portrait ? ['portrait.v1'] : [],
          appearance: { light: palette(false), dark: palette(true), radiusPx: 10, motif: 'leaf' },
        },
        assets: portrait ? { classic: image, chibi: image } : {},
      })
    }
    // Tests may corrupt only their own throwaway database, never an existing store.
    window.editStore = async (run, namespace = 'user-a') => {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('aurelia-characters-v1:' + namespace)
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
      try {
        return await new Promise((resolve, reject) => {
          const tx = db.transaction('versions', 'readwrite')
          const response = run(tx.objectStore('versions'))
          tx.oncomplete = () => resolve(response.result)
          tx.onabort = () => reject(tx.error)
        })
      } finally {
        db.close()
      }
    }
  })
}

async function exercise(ctx, script) {
  const a = ctx.pages()[0],
    b = await ctx.newPage()
  const errors = []
  for (const page of [a, b]) page.on('pageerror', (e) => errors.push(e.message))
  await Promise.all([addApplication(a, script), addApplication(b, script)])
  assert.equal(
    await a.evaluate(async () => {
      await window.store.inspect(window.sample('a'))
      return (await indexedDB.databases()).length
    }),
    0,
  )
  await Promise.all([
    a.evaluate(() => window.store.install(window.sample('a'), { apply: true })),
    b.evaluate(() => window.store.install(window.sample('b'))),
  ])
  const keys = () => b.evaluate(async () => (await window.store.list()).map((p) => p.key).sort())
  assert.deepEqual(await keys(), ['local/a', 'local/b'])
  await b.evaluate(() => window.store.select({ theme: 'local/a', companion: 'local/b' }))
  assert.deepEqual(await a.evaluate(() => window.store.selection()), {
    theme: 'local/a',
    companion: 'local/b',
  })
  assert.deepEqual(
    await a.evaluate(async () => {
      const other = window.start({ storage: 'indexeddb', namespace: 'user-b' })
      try {
        return await other.list()
      } finally {
        other.close()
      }
    }),
    [],
  )
  console.log('PASS preview leaves storage unopened, concurrent installs, mix and namespace isolation')

  // Both tabs confirm against the same version. Only one update is authorized.
  const old = await a.evaluate(async () => (await window.store.get('local/a')).fingerprint)
  const updates = await Promise.all(
    [a, b].map((p, i) =>
      p.evaluate(
        async ({ old, i }) => {
          try {
            return (await window.store.install(window.sample('a', '2.0.' + i), { expectedCurrent: old }))
              .manifest.version
          } catch (cause) {
            return cause.code
          }
        },
        { old, i },
      ),
    ),
  )
  assert.equal(updates.filter((x) => x === 'STALE').length, 1)
  const fresh = updates.find((x) => x !== 'STALE')
  assert.ok(['2.0.0', '2.0.1'].includes(fresh))
  const pendingChoice = await a.evaluate(async (fingerprint) => {
    const { store } = window
    const current = await store.current()
    const checks = await Promise.allSettled([
      store.select({ theme: 'local/a', companion: 'off' }, { theme: fingerprint }),
      store.select({ theme: 'local/b', companion: 'local/a' }, { companion: fingerprint }),
      store.select({ theme: 'local/a', companion: 'follow' }, { companion: fingerprint }),
    ])
    return {
      version: current.manifest.version,
      errors: checks.map((r) => r.reason?.code),
      selection: await store.selection(),
    }
  }, old)
  assert.deepEqual(pendingChoice, {
    version: fresh,
    errors: ['STALE', 'STALE', 'STALE'],
    selection: { theme: 'local/a', companion: 'local/b' },
  })
  console.log('PASS selection pins reject a stale theme, an explicit pet and a following pet')
  await a.evaluate(() => window.store.close())
  await addApplication(a, script)
  assert.equal(
    await a.evaluate(async () => (await window.store.get('local/a')).content.manifest.version),
    fresh,
  )
  assert.equal(
    await a.evaluate(async () => (await window.store.rollback('local/a')).manifest.version),
    '1.0.0',
  )
  assert.equal(
    await b.evaluate(async () => (await window.store.rollback('local/a')).manifest.version),
    fresh,
  )
  console.log('PASS stale confirmation prevented across tabs, reload and one reversible backup')
  const policy = await a.evaluate(async (old) => {
    const revision = (await window.store.get('local/a')).fingerprint
    const collection = (value) =>
      window.start({ storage: 'indexeddb', namespace: 'user-a', revokedFingerprints: [value] })
    const priorRevoked = collection(old)
    const latestRevoked = collection(revision)
    try {
      const first = await priorRevoked.get('local/a')
      const recovered = await latestRevoked.resolve()
      const undo = await priorRevoked.rollback('local/a').then(
        () => 'unexpected',
        (e) => e.code,
      )
      return [
        first.fingerprint === revision,
        recovered.theme.fingerprint === old,
        recovered.theme.recovered,
        undo,
      ]
    } finally {
      priorRevoked.close()
      latestRevoked.close()
    }
  }, old)
  assert.deepEqual(policy, [true, true, true, 'NO_ROLLBACK'])
  console.log(
    'PASS local revocation excludes the active or previous copy without overwriting healthy content',
  )

  const allKeys = () => a.evaluate(() => window.editStore((s) => s.getAllKeys()))
  const before = await allKeys()
  assert.equal(before.length, 4)
  const revision = () =>
    b.evaluate(async () => (await window.editStore((s) => s.get('catalog'))).revision)
  const prior = await revision()
  await a.evaluate((version) => window.store.install(window.sample('a', version)), fresh)
  assert.equal(await revision(), prior, 'Re-installing a preview should not update the database')
  // The data write is queued, then the index write is rejected. The entire
  // transaction must abort, including the pending bytes and backup eviction.
  assert.equal(
    await a.evaluate(async () => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (data, key) {
        if (key === 'catalog') throw new DOMException('Test only', 'QuotaExceededError')
        return put.call(this, data, key)
      }
      try {
        await window.store.install(window.sample('a', '3.0.0'), { apply: true })
        return 'unexpected'
      } catch (cause) {
        return cause.code
      } finally {
        IDBObjectStore.prototype.put = put
      }
    }),
    'LIMIT',
  )
  assert.deepEqual(await allKeys(), before)
  assert.equal(
    await b.evaluate(async () => (await window.store.get('local/a')).content.manifest.version),
    fresh,
  )
  console.log('PASS injected quota failure rolls back the real database transaction')

  const installed = await a.evaluate(async () => (await window.store.get('local/a')).fingerprint)
  const broken = await b.evaluate(async () => {
    const { fingerprint, bytes } = await window.store.get('local/a')
    bytes[bytes.length - 1] ^= 1
    await window.editStore((s) => s.put(bytes, fingerprint))
    return await window.store.list()
  })
  assert.equal(broken.find((p) => p.key === 'local/a').recovered, true)
  assert.equal(broken.find((p) => p.key === 'local/a').canRollback, false)
  assert.equal(await a.evaluate(async () => (await window.store.resolve()).theme.fingerprint), old)
  const cleanup = (fingerprint) =>
    b.evaluate(
      async (token) => window.store.removeUnavailable('local/a', token).catch((e) => e.code),
      fingerprint,
    )
  assert.deepEqual(await a.evaluate(() => window.store.unavailable()), [])
  assert.equal(await cleanup(installed), 'STALE', 'A valid previous copy must survive cleanup')
  await a.evaluate((f) => window.editStore((s) => s.put(Uint8Array.of(1), f)), old)
  assert.deepEqual(await keys(), ['local/b'])
  const invalid = await b.evaluate(() => window.store.catalog())
  assert.deepEqual(invalid.unavailable, [{ key: 'local/a', fingerprint: installed }])
  assert.deepEqual(
    invalid.items.map((item) => item.key),
    ['local/b'],
  )
  assert.deepEqual(await a.evaluate(() => window.store.unavailable()), invalid.unavailable)
  assert.deepEqual(await b.evaluate(() => window.store.selection()), {
    theme: null,
    companion: 'local/b',
  })
  assert.equal(await a.evaluate(() => window.store.get('local/a')), undefined)
  assert.equal(await cleanup(old), 'STALE')
  assert.equal((await allKeys()).length, 4)
  const concurrentCleanup = await Promise.all([
    cleanup(installed),
    a.evaluate((token) => window.store.removeUnavailable('local/a', token), installed),
  ])
  assert.deepEqual(concurrentCleanup.sort(), [false, true])
  assert.equal(await cleanup(installed), false)
  assert.equal((await allKeys()).length, 2)
  assert.deepEqual(await a.evaluate(() => window.store.unavailable()), [])
  assert.deepEqual(await a.evaluate(() => window.store.selection()), {
    theme: null,
    companion: 'local/b',
  })
  // Another tab can repair identical bytes without changing their fingerprint.
  // Cleanup must recheck their health, even when the expected token still matches.
  const repair = await a.evaluate(async (version) => {
    const item = await window.store.install(window.sample('a', version))
    await window.editStore((s) => s.delete(item.fingerprint))
    return (await window.store.unavailable())[0]
  }, fresh)
  assert.equal(repair.fingerprint, installed)
  await a.evaluate((version) => window.store.install(window.sample('a', version)), fresh)
  assert.equal(await cleanup(repair.fingerprint), 'STALE')
  assert.equal((await keys()).length, 2)
  assert.equal(await b.evaluate(() => window.store.remove('local/a')), true)
  assert.equal(await b.evaluate(() => window.store.remove('local/b')), true)
  assert.deepEqual(await allKeys(), ['catalog'])
  console.log('PASS reversible recovery, two damaged copies, idempotent cleanup and a concurrent repair')

  // Removing an explicitly selected pet opts the host out. Start a new
  // exercise in follow mode explicitly, just as a user would.
  assert.deepEqual(await a.evaluate(() => window.store.selection()), { theme: null, companion: 'off' })
  await a.evaluate(() => window.store.select({ theme: null, companion: 'follow' }))
  const loops = await b.evaluate(async () => {
    const store = window.store
    let valid = 0
    for (let i = 0; i < 30; i++) {
      const file = window.sample('loop', '1.0.' + i)
      const preview = await store.inspect(file)
      const item = await store.install(file, { apply: true, expectedFingerprint: preview.fingerprint })
      const slots = await store.resolve()
      if (slots.theme.fingerprint === item.fingerprint && slots.companion === slots.theme) valid++
      await store.remove(item.key)
    }
    return valid
  })
  assert.equal(loops, 30)
  assert.deepEqual(await allKeys(), ['catalog'])
  assert.deepEqual(await keys(), [])
  await verifyBrowserSave(a, b)
  assert.deepEqual(errors, [])
  await Promise.all([a, b].map((p) => p.evaluate(() => window.store.close())))
  console.log('PASS 30 preview, install, activate and remove cycles. No retained payloads.')
}

let context,
  children = []
try {
  console.log(new Date().toISOString(), process.pid, profile, 'isolated browser via pipe, no listener')
  const bundle = await build({
    stdin: {
      contents: `
    import {createCharacterCollection} from './packages/characters/src/collection'
    import {encodeCharacterPack} from './packages/characters/src/index'
    window.start=createCharacterCollection
    window.encode=encodeCharacterPack
  `,
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true,
    write: false,
    target: 'es2022',
    platform: 'browser',
    format: 'iife',
  })
  context = await chromium.launchPersistentContext(profile, {
    executablePath: bin,
    headless: true,
    offline: true,
    serviceWorkers: 'block',
  })
  const unexpected = []
  await context.route('**/*', (route) => {
    if (route.request().url() === url)
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Storage</title>' })
    unexpected.push(route.request().resourceType())
    return route.abort()
  })
  children = ownedProcesses()
  console.log(context.browser().version(), children)
  await exercise(context, bundle.outputFiles[0].text)
  assert.deepEqual(unexpected, [])
} finally {
  children = [...new Set([...children, ...ownedProcesses()])]
  await stop()
  await context?.close()
  for (const duration of [230, 490]) {
    await pause(duration)
    const remaining = children.filter(alive)
    console.log('Remaining owned child processes', remaining)
    assert.deepEqual(remaining, [])
  }
  await rm(profile, { recursive: true, force: true })
}
