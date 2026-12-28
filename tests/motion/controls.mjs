/** Run from the repository root with a standalone Playwright Chromium shell. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, basename } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { tsImport } from 'tsx/esm/api'
const shell = process.env.AU_HEADLESS_SHELL
if (shell) assert.match(basename(shell), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
const { themeNames, themes } = await tsImport('../../packages/themes/src/index.ts', import.meta.url)
const css = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: 'css',
    contents: `
      @import './packages/ui/src/base.css';
      @import './packages/ui/src/navigation.css';
      @import './packages/ui/src/table/style.css';
      @import './packages/ui/src/motion.css';
      @import './packages/themes/src/style.css';
    `,
  },
  bundle: true,
  write: false,
})
const html =
  '<style>' +
  css.outputFiles[0].text +
  '</style>' +
  themeNames
    .map((theme) => {
      const tokens = Object.entries(themes[theme].light)
        .map(([key, value]) => '--au-' + key + ':' + value)
        .join(';')
      return `<section class="au-root" data-theme="${theme}" data-mode="light" style="${tokens}"><button class="au-button au-primary"><svg width="18" height="18"><circle cx="9" cy="9" r="5" fill="currentColor"/></svg>Save</button> <label class="au-check"><input type="checkbox" class="au-switch"></label></section>`
    })
    .join('')
const own = (path) =>
  execFileSync('ps', ['-axo', 'command='], { encoding: 'utf8' })
    .split('\n')
    .filter((line) => line.includes('--user-data-dir=' + path))
for (const hasTouch of [false, true]) {
  const profile = await mkdtemp(join(tmpdir(), 'au-control-motion-'))
  let ctx
  try {
    ctx = await chromium.launchPersistentContext(profile, {
      headless: true,
      offline: true,
      hasTouch,
      executablePath: shell,
    })
    console.log(
      new Date().toISOString(),
      profile,
      'pipe',
      process.platform !== 'win32' && own(profile).length,
    )
    const p = ctx.pages()[0]
    await p.setContent(html)
    const b = p.locator('button').first()
    const scale = (button) => button.evaluate((el) => getComputedStyle(el.querySelector('svg')).scale)
    const rest = await b.boundingBox()
    if (hasTouch) {
      await b.tap()
      await p.waitForFunction(
        () =>
          !matchMedia('(hover: hover) and (pointer: fine)').matches &&
          !document.querySelector('button').matches(':active') &&
          getComputedStyle(document.querySelector('button svg')).scale === 'none',
        null,
        { timeout: 1500 },
      )
      assert.equal(await scale(b), 'none')
    } else {
      await p.keyboard.press('Tab')
      assert.equal(await b.evaluate((el) => el.matches(':focus-visible')), true)
      for (let i = 0; i < themeNames.length; i++) {
        const btn = p.locator('button').nth(i)
        await btn.scrollIntoViewIfNeeded()
        const bounds = await btn.boundingBox()
        await btn.hover()
        await p.waitForFunction(
          (i) => parseFloat(getComputedStyle(document.querySelectorAll('button svg')[i]).scale) > 1.05,
          i,
          { timeout: 1500 },
        )
        assert.deepEqual(await btn.boundingBox(), bounds)
        await p.mouse.down()
        await pause(100)
        assert.ok(Number(await scale(btn)) < 1)
        await p.mouse.up()
      }
      await b.hover()
      await b.evaluate((el) => (el.disabled = true))
      assert.equal(await scale(b), 'none')
      await b.evaluate((el) => (el.disabled = false))
      await p.emulateMedia({ reducedMotion: 'reduce' })
      await b.hover()
      await pause(50)
      assert.equal(await scale(b), 'none')
      assert.deepEqual(await b.boundingBox(), rest)
    }
    const toggle = p.locator('input').first()
    await toggle.check()
    await p.waitForFunction(
      () => getComputedStyle(document.querySelector('input'), '::before').translate === '21px',
      null,
      { timeout: 1500 },
    )
    await toggle.evaluate((el) => (el.dir = 'rtl'))
    await p.waitForFunction(
      () => getComputedStyle(document.querySelector('input'), '::before').translate === '-21px',
      null,
      { timeout: 1500 },
    )
    console.log(
      'PASS',
      hasTouch ? 'touch' : themeNames.length + ' pointer themes, keyboard, disabled, reduced motion',
      '+ RTL switch',
    )
  } finally {
    await ctx?.close()
    if (process.platform !== 'win32')
      for (let i = 0; i < 2; i++) {
        await pause(400)
        assert.equal(own(profile).length, 0)
      }
    await rm(profile, { recursive: true, force: true })
  }
}
