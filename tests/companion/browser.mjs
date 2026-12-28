// node tests/companion/browser.mjs. AU_HEADLESS_SHELL may point to a standalone
// chrome-headless-shell. No app server, installed browser or existing profile.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { build, stop } from 'esbuild'
import { chromium } from 'playwright'
import { artAssets, checkPose, openFixture } from './art-fixture.mjs'

const shell = process.env.AU_HEADLESS_SHELL
if (shell) assert.match(basename(shell), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
const bundle = await build({
  ...artAssets,
  stdin: {
    contents: `
      import {createRoot} from 'react-dom/client'
      import {StrictMode, Profiler} from 'react'
      import {ThemeProvider, notifyCompanion} from '@loie-ui/react'
      import './packages/ui/src/base.css'
      import './packages/ui/src/controls.css'
      import './packages/ui/src/navigation.css'
      import './packages/themes/src/style.css'
      import './packages/ui/src/motion.css'
      import './packages/ui/src/companion/art.css'
      import './packages/ui/src/companion/companion.css'
      import './site/site.css'
      import './site/polish.css'
      import Pets from './site/pets'

      const root = createRoot(document.getElementById('root'))
      window.commits = 0
      window.detach = () => root.unmount()
      window.storm = count => {
        const scope = document.querySelector('form')
        const start = performance.now()
        for(let i=0; i<count; i++) notifyCompanion(scope, i % 3 === 0 ? 'invalid' : i % 3 === 1 ? 'saved' : 'disabled')
        return performance.now() - start
      }
      window.renderDemo = (locale='zh-CN', mode='light') =>
        root.render(<StrictMode><Profiler id="demo" onRender={()=>window.commits++}>
          <ThemeProvider className="site-root" locale={locale} mode={mode}>
            <Pets/>
          </ThemeProvider>
        </Profiler></StrictMode>)
      window.renderDemo()
    `,
    resolveDir: process.cwd(),
    loader: 'tsx',
  },
  jsx: 'automatic',
  bundle: true,
  write: false,
  outdir: 'dist',
}).finally(stop)
const script = bundle.outputFiles.find((file) => file.path.endsWith('.js')).text
const own = (dir) =>
  process.platform === 'win32'
    ? []
    : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((row) => row.includes('--user-data-dir=' + dir))
        .map((row) => row.trim().split(' ')[0])
const dir = await mkdtemp(join(tmpdir(), 'au-companion-'))
let context
try {
  context = await chromium.launchPersistentContext(dir, {
    headless: true,
    offline: true,
    hasTouch: true,
    viewport: { width: 1280, height: 960 },
    executablePath: shell,
  })
  console.log(new Date().toISOString(), dir, 'pipe', own(dir))
  const page = context.pages()[0]
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(3200)
  const requested = await openFixture(page, dir, bundle, '<div id="root"></div>', errors)
  await page.evaluate(() => {
    const request = window.requestAnimationFrame.bind(window)
    window.requested = 0
    window.requestAnimationFrame = (cb) => {
      window.requested++
      return request(cb)
    }
  })
  await page.addScriptTag({ content: script })
  const inline = '.au-companion[data-placement="inline"]'
  const floating = '.au-companion[data-placement="floating"]'
  const pet = page.locator(floating)
  const figure = pet.locator('.au-companion-figure')
  const save = page.locator('button[type="submit"]')
  const disabled = page.locator('form button:disabled')
  const note = page.locator('input[name="note"]')
  const wait = (attributes, selector = floating) => page.waitForSelector(selector + attributes)
  const capture = async (name) => {
    if (process.env.AU_COMPANION_ARTIFACTS)
      await page.screenshot({
        path: join(process.env.AU_COMPANION_ARTIFACTS, name + '.png'),
        fullPage: true,
      })
  }
  const idle = () => page.evaluate(() => [window.requested, window.commits])
  const react = (type) => wait('[data-reaction="' + type + '"]')
  const home = page.locator('.pet-stage-head button[aria-pressed]').first()
  await wait('[data-paused="false"]', inline)
  assert.equal(await page.locator(inline).count(), 1)
  assert.equal(await pet.count(), 0)
  const chibi = page.locator(inline + '[data-variant=chibi]')
  const classic = page.locator(inline + '[data-variant=classic]')
  const style = page.locator('.pet-player-heading [role=radio]')
  assert.equal(await style.count(), 2)
  assert.ok(await style.first().isChecked())
  assert.equal(await page.locator(inline).getAttribute('data-variant'), 'classic')
  await checkPose(classic, 'classic')
  assert.equal(await chibi.count(), 0)
  assert.equal(requested.size, 0, 'CSS poses must not load unused portrait sheets')
  await capture('gallery')
  await style.last().click()
  await checkPose(chibi, 'chibi')
  assert.equal(await classic.count(), 0)
  assert.equal(requested.size, 0, 'CSS poses must not load unused portrait sheets')
  const baseline = await idle()
  await pause(500)
  assert.deepEqual(await idle(), baseline, 'Idle must not schedule animation frames or React updates')
  // The sampler below belongs to the test harness only. Run it after
  // checking that no frame was requested during a normal idle period.
  const samples = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const frames = []
        function sample(time) {
          frames.push(time)
          if (frames.length < 61 && time - frames[0] < 1600) requestAnimationFrame(sample)
          else resolve(frames.slice(1).map((time, index) => time - frames[index]))
        }
        requestAnimationFrame(sample)
      }),
  )
  samples.sort((a, b) => a - b)
  console.log('One visible companion, browser frame intervals in ms', {
    count: samples.length,
    median: samples[Math.floor(samples.length / 2)],
    p95: samples[Math.ceil(samples.length * 0.95) - 1],
  })
  await page.locator(inline).first().locator('.au-companion-figure').tap()
  await wait('[data-reaction="hello"]', inline)
  await checkPose(chibi, 'wave')
  assert.equal(await page.getByRole('button', { name: /机甲/ }).count(), 0)
  if (process.env.AU_COMPANION_ARTIFACTS)
    await chibi
      .locator('.au-companion-speech')
      .evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)))
  await capture('wave')
  await style.first().click()
  await classic.getByRole('button', { name: '休眠' }).click()
  await wait('[data-variant="classic"][data-action="sleep"]', inline)
  await checkPose(classic, 'classic')
  await classic.locator('.au-companion-figure').click()
  await wait('[data-variant="classic"][data-action="idle"]', inline)
  await checkPose(classic, 'classic')
  await style.last().click()
  // Validate in the first mutation checkpoint. Waiting for visibility before
  // submitting would hide the gap between mounting and IntersectionObserver.
  const early = await home.evaluate(
    (button) =>
      new Promise((resolve) => {
        const observer = new MutationObserver(() => {
          const mounted = document.querySelector('.au-companion[data-placement=floating]')
          if (!mounted) return
          observer.disconnect()
          resolve([mounted.dataset.paused, document.querySelector('form').checkValidity()])
        })
        observer.observe(document.getElementById('root'), { childList: true, subtree: true })
        button.click()
      }),
  )
  assert.deepEqual(early, ['true', false])
  await react('invalid')
  await checkPose(pet, 'question')
  await home.click()
  await pet.waitFor({ state: 'detached' })
  console.log('PASS native validation in the first visible mount')
  await home.click()
  await wait('[data-paused="false"]')
  assert.equal(await pet.getByRole('button', { name: /机甲/ }).count(), 0)
  await note.focus()
  await figure.click()
  await react('hello')
  assert.equal(await note.evaluate((el) => el === document.activeElement), true)
  await save.click()
  await react('invalid')
  await checkPose(pet, 'question')
  assert.equal(await note.evaluate((el) => el === document.activeElement), true)
  await pause(510)
  const box = await disabled.boundingBox()
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await react('disabled')
  assert.equal(await disabled.isDisabled(), true)
  await pause(510)
  await note.fill('Message for tomorrow')
  await checkPose(pet, 'typing')
  await note.press('Enter')
  await react('saved')
  await checkPose(pet, 'celebrate')
  assert.match(await page.locator('.pet-status').textContent(), /Message for tomorrow/)
  assert.equal(await note.evaluate((el) => el === document.activeElement), true)
  assert.doesNotMatch(await pet.textContent(), /Message for tomorrow/)
  await capture('saved')
  await pet.getByRole('button', { name: '休眠' }).click()
  await wait('[data-action="sleep"][data-paused="true"]')
  await checkPose(pet, 'sleep')
  await page.evaluate(() => window.storm(500))
  await pause(110)
  assert.equal(await pet.getAttribute('data-reaction'), null)
  await figure.click()
  await wait('[data-action="idle"]')
  const grip = await figure.boundingBox()
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
  await page.mouse.down()
  const [, start] = await idle()
  await page.mouse.move(125, 185, { steps: 30 })
  await wait('[data-action="drag"]')
  await wait('[data-grip="lift"]')
  // The grip, not the centre of the picture, sits under the captured pointer.
  const contact = await pet.locator('.au-companion-grip').boundingBox()
  assert.ok(
    Math.abs(contact.x + contact.width / 2 - 125) < 1 &&
      Math.abs(contact.y + contact.height / 2 - 185) < 1,
  )
  await page.mouse.up()
  await wait('[data-action="idle"]')
  await wait(':not([data-settling])')
  const [, finish] = await idle()
  assert.ok(finish - start <= 3, 'Drag should not commit React state on every move')
  assert.ok((await pet.boundingBox()).x <= 20)
  assert.equal(await pet.getAttribute('data-reaction'), null)
  await figure.press('ArrowRight')
  assert.ok((await pet.boundingBox()).x > 1000)
  const sleeveStart = await figure.boundingBox()
  await page.mouse.move(
    sleeveStart.x + sleeveStart.width * 0.73,
    sleeveStart.y + sleeveStart.height * 0.6,
  )
  await page.mouse.down()
  await page.mouse.move(650, 300, { steps: 12 })
  await wait('[data-grip="tug"]')
  await pet.locator('.au-ca[data-action=drag][data-grip=tug]').waitFor()
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await wait('[data-action="idle"]:not([data-grip],[data-settling])')
  assert.ok((await pet.boundingBox()).x > 1000)
  assert.equal(await pet.getAttribute('data-reaction'), null)
  const enter = pet.getByRole('button', { name: '贴边探头' })
  await enter.press('Enter')
  await wait('[data-action="peek"]')
  const resting = pet.locator('.au-ca[data-pose="peek"]')
  await checkPose(pet, 'peek')
  assert.equal(requested.size, 0, 'CSS poses must not load unused portrait sheets')
  await page.keyboard.press('Escape')
  await wait('[data-action="idle"]')
  assert.equal(await resting.count(), 0)
  const startRect = await figure.boundingBox()
  await page.mouse.move(startRect.x + startRect.width / 2, startRect.y + startRect.height / 2)
  await page.mouse.down()
  await page.mouse.move(32, page.viewportSize().height - 25, { steps: 18 })
  await page.mouse.up()
  await wait('[data-action="peek"]')
  await pause(330)
  const atEdge = await pet.boundingBox()
  assert.ok(Math.abs(atEdge.x) < 1 && Math.abs(atEdge.y + atEdge.height - page.viewportSize().height) < 1)
  const cost = await idle()
  await page.evaluate(() => window.storm(150))
  await pause(170)
  assert.deepEqual(await idle(), cost, 'A resting companion should not poll or handle form feedback')
  await figure.click()
  await wait('[data-action="idle"]')
  await figure.press('ArrowRight')
  await pet.getByRole('button', { name: '收起星点' }).press('Enter')
  await wait('[data-collapsed="true"]')
  assert.equal(await figure.count(), 0)
  assert.equal(
    await pet.getByRole('button', { name: '展开星点' }).evaluate((el) => el === document.activeElement),
    true,
  )
  await page.keyboard.press('Enter')
  await wait('[data-collapsed="false"]')
  await pause(80)
  const [, beforeStorm] = await idle()
  const dispatchMs = await page.evaluate(() => window.storm(10000))
  await react('invalid')
  const [, afterStorm] = await idle()
  assert.ok(afterStorm - beforeStorm <= 2)
  console.log('10000 local notifications', {
    dispatchMs,
    commits: afterStorm - beforeStorm,
    dragCommits: finish - start,
  })
  await home.click()
  await pet.waitFor({ state: 'detached' })
  for (let i = 0; i < 5; i++) {
    await home.click()
    await wait('[data-paused="false"]')
    await home.click()
    await pet.waitFor({ state: 'detached' })
  }
  // Let the new inline portrait paint before testing it leaving the viewport.
  await wait('[data-paused="false"]', inline)
  await checkPose(chibi, 'chibi')
  await page.setViewportSize({ width: 320, height: 220 })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await wait('[data-paused="true"]', inline)
  await checkPose(chibi, 'chibi')
  await page.setViewportSize({ width: 320, height: 560 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await wait('[data-paused="false"]', inline)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await wait('[data-paused="true"]', inline)
  assert.equal(
    await page
      .locator('.au-ca')
      .first()
      .evaluate(
        (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
      ),
    0,
  )
  for (const locale of ['zh-CN', 'en-US']) {
    await page.evaluate(
      (locale) => window.renderDemo(locale, locale === 'en-US' ? 'dark' : 'light'),
      locale,
    )
    await page.waitForSelector('[lang="' + locale + '"]')
    await capture('narrow-' + locale)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    for (const option of [style.first(), style.last()]) {
      await option.tap()
      assert.equal(await page.locator(inline).count(), 1)
      const box = await page.locator(inline).boundingBox()
      assert.ok(box.width > 0 && box.x >= 0 && box.x + box.width <= 320)
    }
  }
  await home.tap()
  await wait('[data-paused="true"]')
  assert.equal(await pet.locator('[data-peek-available],.au-ca[data-pose="peek"]').count(), 0)
  assert.equal(await pet.getAttribute('data-peek-available'), null)
  await figure.tap()
  await react('hello')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await capture('narrow-float')
  for (const target of [note, save, disabled]) {
    const visible = await target.evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect()
      return [0.1, 0.5, 0.9].every((t) =>
        el.contains(document.elementFromPoint(x + width * t, y + height / 2)),
      )
    })
    assert.ok(visible, 'Floating companion obscures the form at the end of the page')
  }
  const f = await pet.boundingBox()
  assert.ok(f.y >= 0 && f.x >= 0 && f.y + f.height <= 560 && f.x + f.width <= 320)
  await page.evaluate(() => window.detach())
  const afterUnmount = await idle()
  await pause(200)
  assert.deepEqual(await idle(), afterUnmount)
  assert.deepEqual(errors, [])
  console.log(
    'PASS local form, disabled pointer, focus, drag, keyboard, lifecycle, motion, 320px and touch',
  )
} finally {
  await context?.close()
  for (let i = 0; i < 2; i++) {
    await pause(350)
    assert.deepEqual(own(dir), [])
  }
  await rm(dir, { recursive: true, force: true })
}
