import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { resolve, basename, join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
const bin = process.env.AU_HEADLESS_SHELL
if (bin) assert.match(basename(bin), /^(chrome-headless-shell|headless_shell)(\.exe)?$/)
const { themes } = JSON.parse(await readFile('packages/ui/ai/manifest.json', 'utf8'))
const dir = await mkdtemp(join(tmpdir(), 'au-pack-'))
const out = resolve('artifacts/theme-review')
const name = process.argv[2] || themes.at(-1)
assert(themes.includes(name))
let browser
try {
  console.log(new Date().toISOString(), dir, 'via pipe')
  await mkdir(out, { recursive: true })
  browser = await chromium.launchPersistentContext(dir, {
    offline: true,
    executablePath: bin,
    viewport: { width: 1440, height: 970 },
    headless: true,
  })
  const p = browser.pages()[0],
    errors = []
  p.setDefaultTimeout(4000)
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(pathToFileURL(resolve('artifacts/preview/theme-' + name + '.html')).href)
  const root = p.locator('.site-root')
  assert.equal(await root.getAttribute('data-theme'), name)
  const art = p.locator('.scene img')
  const ext = await art.getAttribute('src').then((url) => url.split('.').at(-1))
  async function snap(id) {
    await art.evaluate((el) => el.decode())
    await p.mouse.move(500, 600)
    await p.mouse.move(12, 28)
    await p.waitForTimeout(880)
    await p.screenshot({ path: join(out, name + '-' + ext + '-' + id + '.png') })
  }
  await snap('day')
  await p.locator('.appearance select').selectOption('dark')
  await snap('night')
  await p.locator('.lang').click()
  for (const width of [
    320, 360, 375, 390, 405, 425, 640, 730, 731, 768, 820, 1060, 1100, 1120, 1152, 1200, 1201, 1260, 1280,
    1360, 1440,
  ]) {
    await p.setViewportSize({ width, height: 844 })
    await p.locator('.density-control select').selectOption('large')
    const state = await p.evaluate(() => {
      const q = document.querySelector('.top nav')
      const r = document.querySelector('.journal-editor .au-charm')?.getBoundingClientRect()
      const b = document.querySelector('.journal-editor .au-card-title button')?.getBoundingClientRect()
      return [
        document.documentElement.scrollWidth - innerWidth,
        q.scrollWidth - q.clientWidth,
        r && b && r.width > 1 && r.right > b.left && r.bottom > b.top && r.top < b.bottom,
      ]
    })
    if (state[0] > 1 || state[1] > 1 || state[2]) errors.push([width, ...state])
    if (width === 375) await snap('mobile')
  }
  console.log(name, ext, errors)
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  if (process.platform !== 'win32')
    for (let i = 0; i < 2; i++) {
      await new Promise((resolve) => setTimeout(resolve, 450))
      assert(
        !execFileSync('ps', ['-axo', 'command='], { encoding: 'utf8' }).includes(
          '--user-data-dir=' + dir,
        ),
      )
    }
  await rm(dir, { recursive: true, force: true })
}
