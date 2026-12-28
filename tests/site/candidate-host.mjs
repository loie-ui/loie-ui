// Run in an isolated candidate source folder after npm run build.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createConnection } from 'node:net'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, resolve, join, extname } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { chromium } from 'playwright'
import { checkProjectSite } from './subpath.mjs'

const root = resolve('dist')
const names = new Set(await readdir(root, { recursive: true }))
const profile = await mkdtemp(join(tmpdir(), 'loie-pages-'))
const prefix = '/loie-ui/'
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8',
}
const trace = {
  at: new Date().toISOString(),
  pid: process.pid,
  profile,
  errors: [],
  cleanup: [],
  requests: [],
}
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  const key = pathname.slice(prefix.length) || 'index.html'
  if (req.method !== 'GET' || !pathname.startsWith(prefix) || !names.has(key)) {
    trace.errors.push('Unlisted ' + pathname)
    res.writeHead(404).end()
    return
  }
  try {
    const body = await readFile(join(root, key))
    trace.requests.push(key)
    if (/\.(mp4|webm)$/.test(key) && req.headers.range) {
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
      const from = Number(range?.[1]),
        to = Math.min(Number(range?.[2] || body.length - 1), body.length - 1)
      if (!range || from > to) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + body.length }).end()
        return
      }
      res
        .writeHead(206, {
          'Content-Type': mime[extname(key)],
          'Content-Range': 'bytes ' + from + '-' + to + '/' + body.length,
          'Content-Length': to - from + 1,
          'Accept-Ranges': 'bytes',
        })
        .end(body.subarray(from, to + 1))
      return
    }
    res
      .writeHead(200, {
        'Content-Type': mime[extname(key)] ?? 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      .end(body)
  } catch {
    trace.errors.push('Missing ' + pathname)
    res.writeHead(404).end()
  }
})
const own = () =>
  execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
    .split('\n')
    .filter((s) => s.includes('--user-data-dir=' + profile))
    .map((s) => Number.parseInt(s))
let work
try {
  const executablePath = process.env.AU_HEADLESS_SHELL
  if (executablePath)
    assert.match(basename(executablePath), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  trace.port = server.address().port
  const site = 'http://127.0.0.1:' + trace.port + prefix
  work = await chromium.launchPersistentContext(profile, {
    headless: true,
    executablePath,
    serviceWorkers: 'block',
    viewport: { width: 1440, height: 968 },
  })
  trace.browser = own()
  console.log('Local static candidate', trace)
  await work.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith(site) || /^(?:blob|data):/.test(url)) return route.continue()
    trace.errors.push('Out of scope request ' + url)
    return route.abort()
  })
  const page = work.pages()[0]
  page.setDefaultTimeout(5500)
  page.on('pageerror', (e) => trace.errors.push(e.message))
  await checkProjectSite(page, site, { withPlanner: true })
  // Return an actual 404 until the person retries. An unexpected pass must
  // not be possible just because the browser reused an earlier media range.
  const interrupted = await work.newPage()
  try {
    let attempts = 0
    const match = /\/companion-reel\/classic-v1\.(mp4|webm)$/
    await interrupted.route(match, (route) => {
      attempts++
      return route.fulfill({ status: 404, body: '' })
    })
    await interrupted.goto(site + '#/welcome/companions')
    await interrupted.locator('.reel-index button').nth(2).click()
    await interrupted.locator('.reel-stage [role=alert]').waitFor({ timeout: 8000 })
    assert.ok(attempts > 0 && attempts <= 3)
    await interrupted.unroute(match)
    await interrupted.locator('.reel-start').click()
    await interrupted.waitForFunction(
      () => {
        const video = document.querySelector('.reel-stage video')
        return (
          !video.paused &&
          !video.seeking &&
          video.readyState >= 2 &&
          video.currentTime >= 16 &&
          video.currentTime < 24
        )
      },
      null,
      { timeout: 12000 },
    )
    assert.equal(await interrupted.locator('.reel-stage [role=alert]').count(), 0)
    console.log('PASS video 404, visible failure, explicit retry and chapter recovery')
  } finally {
    await interrupted.close()
  }
  // The idle sheet is optional. Simulate its absence without touching the
  // distribution and check the independently painted portrait after recall.
  const missing = await work.newPage()
  try {
    missing.setDefaultTimeout(6500)
    await missing.setViewportSize({ width: 375, height: 812 })
    await missing.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' })
    await missing.addInitScript(() => {
      localStorage.setItem('aurelia.prefs.v1', JSON.stringify({ mode: 'dark', locale: 'en-US' }))
      localStorage.removeItem('loie-ui.website.companion.collapsed.v1')
      document.addEventListener('readystatechange', () => {
        if (document.readyState === 'interactive')
          window.__firstPaper = getComputedStyle(document.documentElement).backgroundColor
      })
    })
    let attempts = 0
    await missing.route('**/loie-corner/classic-idle.webp', (route) => {
      attempts++
      return route.fulfill({ status: 404, body: '', contentType: 'text/plain' })
    })
    missing.on('pageerror', (e) => trace.errors.push(e.message))
    await missing.goto(site + '#/welcome')
    await missing.locator('.site-root[data-mode=dark]').waitFor()
    assert.equal(await missing.evaluate(() => window.__firstPaper), 'rgb(19, 25, 43)')
    const ready = () =>
      missing.waitForFunction(() => {
        const hero = document.querySelector('.welcome-portrait')
        const image = document.querySelector('.site-buddy .au-loie-portrait')
        if (!hero?.naturalWidth || !image?.getBoundingClientRect().width) return false
        const style = getComputedStyle(image)
        return (
          style.visibility === 'visible' &&
          style.opacity === '1' &&
          style.backgroundImage.includes(hero.currentSrc)
        )
      })
    await ready()
    assert.ok(attempts > 0)
    const dock = missing.locator('.site-buddy')
    const figure = dock.locator('.au-companion-figure')
    await figure.hover()
    await dock.locator('.au-companion-minimize').click()
    await dock.locator('button[aria-expanded=false]').click()
    await ready()
    await figure.click()
    await dock.locator('canvas[data-clip=hello]').waitFor()
    await ready()
    assert.ok(attempts <= 5, 'Avoid automatic retry loops')
    console.log('PASS dark startup, idle 404, static recovery, minimize, restore and greet')
  } finally {
    await missing.close()
  }
  const listing = await page.request.get(site + 'llms.txt')
  assert.equal(listing.status(), 200)
  const links = new Set(Array.from((await listing.text()).matchAll(/\]\(([^)]+)\)/g), (m) => m[1]))
  assert.ok(links.size > 248)
  for (const link of links) {
    const url = new URL(link, site)
    assert.ok(url.href.startsWith(site + 'ai/'), link)
    const file = await page.request.get(url.href)
    assert.equal(file.status(), 200, link)
    assert.deepEqual(await file.body(), await readFile(join(root, link)))
    await file.dispose()
  }
  trace.verifiedIndexFiles = links.size
  assert.deepEqual(trace.errors, [])
  console.log('PASS root llms.txt points to', links.size, 'reachable guides under', prefix)
} finally {
  try {
    await work?.close()
  } finally {
    server.closeAllConnections()
    await new Promise((done) => server.close(done))
    for (const delay of [300, 600]) {
      await pause(delay)
      const active = await new Promise((done) => {
        if (!trace.port) {
          done(false)
          return
        }
        const socket = createConnection({ port: trace.port, host: '127.0.0.1' })
        socket.once('connect', () => {
          socket.destroy()
          done(true)
        })
        socket.once('error', () => {
          socket.destroy()
          done(false)
        })
      })
      trace.cleanup.push({ browser: own(), active })
    }
    if (!trace.cleanup.at(-1).browser.length) await rm(profile, { recursive: true, force: true })
    console.log('Check browser and port', trace.cleanup)
    await mkdir('artifacts/pages', { recursive: true })
    await writeFile(
      join('artifacts/pages', 'pages-' + Date.now() + '.json'),
      JSON.stringify(trace, null, 2) + '\n',
    )
    assert.ok(trace.cleanup.every((c) => !c.active && !c.browser.length))
  }
}
