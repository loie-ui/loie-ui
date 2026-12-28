// node tests/cursor/browser.mjs (optionally set AU_HEADLESS_SHELL to an isolated shell).
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const shell = process.env.AU_HEADLESS_SHELL
if (shell) assert.match(basename(shell), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
const bundle = await build({
  stdin: {
    contents: `
      import {createRoot} from 'react-dom/client'
      import {StrictMode} from 'react'
      import {themes, themeNames} from '@loie-ui/themes'
      import {FluidCursor} from './packages/ui/src/cursor'
      import './packages/ui/src/base.css'
      import './packages/themes/src/style.css'
      import './packages/ui/src/cursor.css'
      const root = createRoot(document.querySelector('#mount'))
      window.detach = () => root.unmount()
      window.themes = themeNames
      window.change = (name, dark = false) => {
        let x = document.querySelector('.au-root')
        x.dataset.theme = name
        x.dataset.mode = dark ? 'dark' : 'light'
        for(const [key, value] of Object.entries(themes[name][x.dataset.mode]))
          x.style.setProperty('--au-' + key, value)
      }
      window.change('clover')
      root.render(<StrictMode><FluidCursor /></StrictMode>)
    `,
    resolveDir: process.cwd(),
    loader: 'tsx',
  },
  jsx: 'automatic',
  bundle: true,
  write: false,
  outdir: 'dist',
})
const css = bundle.outputFiles.find((file) => file.path.endsWith('.css')).text
const script = bundle.outputFiles.find((file) => file.path.endsWith('.js')).text
const html = `<style>
${css}
body { margin:0 }
.au-root { min-height:450px; padding:16px; transform:translateZ(0) }
button,input,#grip,#test { vertical-align:middle; margin:6px; min-height:36px }
#grip,#test {display:inline-block; padding:8px; user-select:none}
#grip {cursor:grab}
#rail {width:310px;height:68px; overflow:auto}
#rail div {height:68px}
dialog {background:#132033;padding:60px}
#top {position:fixed; z-index:2147483647; top:300px; left:300px;width:70px;height:70px;background:blue}
</style>
<div id="root"><div class="au-root"><span id="mount"></span>
<button id="send" onclick="this.textContent='Sent'"><strong>Send</strong></button>
<input id="edit" /><button disabled id="disabled">Disabled</button><button id="busy" aria-busy="true">Wait</button>
<div id="grip" onpointerdown="this.setPointerCapture(event.pointerId)">Drag</div>
<div id="test">Preview</div>
<p><input type="range" value="65" id="slider" class="au-slider" />
<input type="range" dir="rtl" value="38" id="rtl" class="au-slider" /></p>
<div id="rail"><div style="cursor:help">Info</div><div style="cursor:zoom-in">Zoom</div></div>
<div class="au-root" data-theme="tide" style="min-height:50px"><button id="nested">Inner</button></div>
<div id="top"></div><dialog><button id="ok">OK</button></dialog>
</div></div>
<button id="outside">Host</button>`
const own = (path) =>
  execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
    .split('\n')
    .filter((row) => row.includes('--user-data-dir=' + path))
    .map((row) => row.trim().split(' ')[0])
for (const hasTouch of [false, true]) {
  const dir = await mkdtemp(join(tmpdir(), 'au-cursor-'))
  let context
  try {
    context = await chromium.launchPersistentContext(dir, {
      headless: true,
      ignoreDefaultArgs: ['--hide-scrollbars'],
      offline: true,
      hasTouch,
      deviceScaleFactor: 2,
      executablePath: shell,
    })
    console.log(new Date().toISOString(), dir, 'pipe', process.platform !== 'win32' && own(dir))
    const page = context.pages()[0]
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.setDefaultTimeout(2200)
    await page.setContent(html)
    await page.addScriptTag({ content: script })
    const canvas = page.locator('.au-fluid-cursor')
    const wait = (kind) =>
      page.waitForFunction(
        (kind) => document.querySelector('.au-fluid-cursor:popover-open')?.dataset.kind === kind,
        kind,
      )
    const active = () => page.locator('[data-au-cursor-active]').count()
    const hover = async (id, kind) => {
      await page.locator('#' + id).hover()
      await wait(kind)
      assert.equal(await active(), 1)
      assert.equal(
        await page.locator('[data-au-cursor-active]').evaluate((x) => getComputedStyle(x).cursor),
        'none',
      )
    }
    await page.waitForSelector('[data-au-fluid-scope]')
    if (hasTouch) {
      await page.locator('#send').tap()
      assert.equal(await active(), 0)
      assert.equal(await canvas.isVisible(), false)
      assert.equal(await page.locator('#send').textContent(), 'Sent')
    } else {
      await hover('send', 'pointer')
      await page.mouse.down()
      await page.waitForSelector('canvas[data-pressed]')
      await page.mouse.up()
      assert.equal(await page.locator('#send').textContent(), 'Sent')
      await hover('edit', 'text')
      await page.locator('#edit').fill('Hello')
      await hover('disabled', 'not-allowed')
      await hover('busy', 'wait')
      await page.locator('#busy').evaluate((x) => x.removeAttribute('aria-busy'))
      await wait('pointer')
      await hover('nested', 'pointer')
      assert.equal(await canvas.getAttribute('data-theme'), 'tide')
      await hover('grip', 'grab')
      await page.mouse.down()
      await wait('grabbing')
      await page.mouse.move(340, 325)
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#top')).cursor === 'none')
      await wait('grabbing')
      await page.mouse.move(35, 470)
      await page.waitForSelector('canvas:popover-open', { state: 'detached' })
      await page.mouse.move(340, 325)
      await wait('grabbing')
      await page.mouse.up()
      await wait('default')
      await hover('slider', 'grab')
      await page.mouse.down()
      await wait('grabbing')
      await page.mouse.up()
      const slider = page.locator('#slider')
      await slider.focus()
      const value = Number(await slider.inputValue())
      await page.keyboard.press('ArrowRight')
      assert.equal(Number(await slider.inputValue()), value + 1)
      assert.equal(await slider.evaluate((x) => getComputedStyle(x).appearance), 'none')
      await hover('rail', 'help')
      await page.locator('#rail').evaluate((x) => (x.scrollTop = 68))
      await wait('zoom-in')
      for (const kind of [
        'default',
        'grab',
        'grabbing',
        'zoom-out',
        'zoom-in',
        'progress',
        'wait',
        'help',
        'not-allowed',
        'move',
        'cell',
        'copy',
        'alias',
        'context-menu',
        'crosshair',
        'ew-resize',
        'ns-resize',
        'nesw-resize',
        'nwse-resize',
        'vertical-text',
      ]) {
        await page.locator('#test').evaluate((x, k) => (x.dataset.auCursor = k), kind)
        await hover('test', kind)
      }
      await page.mouse.move(333, 329)
      await wait('default')
      await pause(220)
      const result = await canvas.evaluate((c) => {
        const box = c.getBoundingClientRect()
        return [
          box.x + box.width / 2,
          box.y + box.height / 2,
          c.width / box.width,
          getComputedStyle(c).pointerEvents,
          document.elementFromPoint(333, 329).id,
        ]
      })
      assert.deepEqual(result, [333, 329, 2, 'none', 'top'])
      const marks = new Set()
      const rails = new Set()
      const themes = await page.evaluate(() => window.themes)
      for (const theme of themes) {
        await page.evaluate((theme) => window.change(theme, true), theme)
        await page.waitForFunction(
          (theme) => document.querySelector('canvas').dataset.theme === theme,
          theme,
        )
        marks.add(await canvas.evaluate((c) => c.toDataURL()))
        rails.add(
          await page.evaluate(
            () => getComputedStyle(document.documentElement, '::-webkit-scrollbar-thumb').backgroundColor,
          ),
        )
      }
      assert.equal(marks.size, themes.length)
      assert.equal(rails.size, themes.length)
      console.log(themes.length, 'distinct cursor images and viewport scrollbar styles')
      assert.equal(
        await page.locator('#rail').evaluate((el) => getComputedStyle(el, '::-webkit-scrollbar').width),
        '12px',
      )
      await canvas.evaluate((c) => {
        const context = c.getContext('2d')
        const clear = context.clearRect.bind(context)
        window.framesDrawn = 0
        context.clearRect = (...args) => {
          window.framesDrawn++
          clear(...args)
        }
      })
      await page.mouse.move(405, 325)
      await page.mouse.move(760, 325)
      await page.waitForSelector('canvas[data-comet]')
      if (process.env.AU_CURSOR_SCREENSHOT)
        await page.screenshot({
          path: process.env.AU_CURSOR_SCREENSHOT.replace('.png', '-trail.png'),
          clip: { x: 0, y: 60, width: 830, height: 300 },
        })
      await page.waitForSelector('canvas[data-comet]', { state: 'detached' })
      const count = await page.evaluate(() => window.framesDrawn)
      assert.ok(count > 1)
      await pause(90)
      assert.equal(await page.evaluate(() => window.framesDrawn), count)
      await page.locator('dialog').evaluate((x) => x.showModal())
      await hover('ok', 'pointer')
      await pause(180)
      assert.equal(await canvas.evaluate((x) => x.matches(':popover-open')), true)
      if (process.env.AU_CURSOR_SCREENSHOT)
        await page.screenshot({
          path: process.env.AU_CURSOR_SCREENSHOT,
          clip: { x: 545, y: 260, width: 190, height: 200 },
        })
      await page.keyboard.press('Escape')
      await page.waitForSelector('dialog', { state: 'hidden' })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.mouse.move(450, 325)
      await page.mouse.move(850, 325)
      await wait('default')
      assert.equal(await page.locator('canvas[data-comet]').count(), 0)
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
      assert.equal(await active(), 0)
      await hover('send', 'pointer')
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      assert.equal(await active(), 0)
      await hover('grip', 'grab')
      await page.locator('#outside').hover()
      assert.equal(await active(), 0)
      assert.equal(await canvas.isVisible(), false)
      await hover('send', 'pointer')
      await page.emulateMedia({ forcedColors: 'active' })
      await page.waitForSelector('[data-au-cursor-active]', { state: 'detached' })
      await page.emulateMedia({ forcedColors: 'none' })
      await hover('grip', 'grab')
    }
    await page.evaluate(() => window.detach())
    assert.equal(await active(), 0)
    assert.equal(await page.locator('[data-au-fluid-scope]').count(), 0)
    if (!hasTouch) {
      await page.evaluate(() =>
        Object.defineProperty(HTMLCanvasElement.prototype, 'showPopover', { value: undefined }),
      )
      await page.addScriptTag({ content: script })
      await page.waitForSelector('[data-au-cursor-fallback]')
      assert.match(await page.locator('#edit').evaluate((x) => getComputedStyle(x).cursor), /^url\(/)
      await page.evaluate(() => window.detach())
      assert.equal(await page.locator('[data-au-cursor-fallback]').count(), 0)
    }
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      hasTouch
        ? 'touch'
        : 'themes + cursor states + DPR + slider + pointer capture + scroll + dialog + motion + contrast + isolation',
    )
  } finally {
    await context?.close()
    if (process.platform !== 'win32')
      for (let i = 0; i < 2; i++) {
        await pause(350)
        assert.deepEqual(own(dir), [])
      }
    await rm(dir, { recursive: true, force: true })
  }
}
