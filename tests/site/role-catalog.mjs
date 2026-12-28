// Test the assembled Pages artifact including its separately released data.
// Use a fresh profile. The read-only server exposes only static files in dist.
import assert from 'node:assert/strict'
import { readFile, readdir, mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createConnection } from 'node:net'
import { once } from 'node:events'
import { join, extname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { setTimeout as pause } from 'node:timers/promises'
import { chromium } from 'playwright'
import { checkRoles } from './role-journey.mjs'

const prefix = '/loie-ui/'
const files = new Set(
  (await readdir('dist', { recursive: true, withFileTypes: true }))
    .filter((ent) => ent.isFile())
    .map((ent) => join(ent.parentPath, ent.name).replaceAll('\\', '/').slice(5)),
)
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.aur': 'application/octet-stream',
}
const report = { at: new Date(), pid: process.pid, cleanup: [], errors: [], requests: [], cases: [] }
const profile = (report.profile = await mkdtemp(join(tmpdir(), 'loie-roles-')))
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname
    const key = pathname.slice(prefix.length) || 'index.html'
    if (req.method !== 'GET' || !pathname.startsWith(prefix) || !files.has(key))
      return res.writeHead(404).end()
    const bytes = await readFile(join('dist', key))
    res
      .writeHead(200, {
        'Content-Type': mime[extname(key)] ?? 'application/octet-stream',
        'Content-Length': bytes.length,
      })
      .end(bytes)
  } catch {
    res.writeHead(500).end()
  }
})
const own = () =>
  execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
    .split('\n')
    .filter((row) => row.includes('--user-data-dir=' + profile))
    .map((n) => Number.parseInt(n, 10))
const folder = 'artifacts/roles'
const stamp = Date.now()
let context
try {
  await mkdir(folder, { recursive: true })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  report.port = server.address().port
  const site = 'http://127.0.0.1:' + report.port + prefix
  context = await chromium.launchPersistentContext(profile, {
    headless: true,
    serviceWorkers: 'block',
    viewport: { width: 1440, height: 900 },
  })
  report.browser = own()
  console.log('Role preview session', report)
  await context.route('**/*', (r) => {
    const url = r.request().url()
    if (url.startsWith(site) || /^(blob|data):/.test(url)) return r.continue()
    report.errors.push('unexpected origin')
    return r.abort()
  })
  const page = context.pages()[0]
  try {
    await checkRoles(page, site, report, folder)
    assert.deepEqual(report.errors, [])
    report.ok = true
  } catch (error) {
    await page.screenshot({ path: join(folder, 'stop-' + stamp + '.jpg') }).catch(() => {})
    report.problem = error.message.slice(0, 500)
    // Only non-sensitive layout and presentation state. Avoid field text,
    // entire page dumps and request headers in public Actions output.
    report.layout = await page
      .evaluate(() => {
        const box = (selector) => {
          const r = document.querySelector(selector)?.getBoundingClientRect()
          return r && [r.x, r.y, r.width, r.height].map(Math.round)
        }
        const dock = document.querySelector('.site-corner')
        const buddy = dock?.querySelector('.site-buddy')
        const clip = buddy?.querySelector('canvas')
        return {
          scrollY,
          viewport: [innerWidth, innerHeight],
          selected: document.querySelector('[data-cast][aria-pressed="true"]')?.getAttribute('data-cast'),
          dockHidden: dock?.hidden,
          visibility: buddy && getComputedStyle(buddy).visibility,
          buddy: box('.site-buddy'),
          actor: dock?.dataset.source,
          variant: buddy?.dataset.variant,
          sheet: clip && [clip.width, clip.height, clip.dataset.clip],
          player: box('.switch-player'),
          chooser: box('.cast-strip'),
        }
      })
      .catch(() => null)
    console.log('Stopped after', report.cases.at(-1), report.errors, report.layout)
    throw error
  }
} finally {
  try {
    await context?.close()
  } finally {
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
    for (const delay of [210, 620]) {
      await pause(delay)
      const active = await new Promise((resolve) => {
        if (!report.port) return resolve(false)
        const socket = createConnection({ port: report.port, host: '127.0.0.1' })
        socket.once('connect', () => {
          socket.destroy()
          resolve(true)
        })
        socket.once('error', () => resolve(false))
      })
      report.cleanup.push({ active, pids: own() })
    }
    if (!report.cleanup.at(-1).pids.length) await rm(profile, { recursive: true, force: true })
    await writeFile(join(folder, 'roles-' + stamp + '.json'), JSON.stringify(report, null, 2) + '\n')
    console.log('Closed', report.cleanup)
    assert(report.cleanup.every((c) => !c.active && !c.pids.length))
  }
}
