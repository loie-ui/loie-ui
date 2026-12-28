import { chromium } from 'playwright'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve, join, basename } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
const executablePath = process.env.AU_HEADLESS_SHELL
if (executablePath)
  assert.match(basename(executablePath), /^(chrome-headless-shell|headless_shell)(\.exe)?$/)
const out = resolve('artifacts/spacing')
const { themes } = JSON.parse(await readFile('packages/ui/ai/manifest.json', 'utf8'))
const profile = await mkdtemp(join(tmpdir(), 'au-spacing-'))
const observations = []
let ctx
try {
  await mkdir(out, { recursive: true })
  ctx = await chromium.launchPersistentContext(profile, {
    headless: true,
    executablePath,
    deviceScaleFactor: 2,
    offline: true,
  })
  const page = ctx.pages()[0]
  const base = pathToFileURL(resolve('artifacts/preview/index.html')).href
  console.log(new Date().toISOString(), profile, 'pipe')
  page.setDefaultTimeout(3500)
  await page.goto(base + '#/home')
  const seals = page.locator('.seals button')
  await seals.first().waitFor()
  assert.equal(await seals.count(), themes.length)
  async function snap(selector, name) {
    const target = page.locator(selector).first()
    await target.scrollIntoViewIfNeeded()
    const b = await target.boundingBox()
    await page.screenshot({
      path: join(out, name + '.png'),
      animations: 'disabled',
      clip: {
        x: Math.max(0, b.x - 8),
        y: Math.max(0, b.y - 8),
        width: b.width + 16,
        height: b.height + 16,
      },
    })
  }
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 })
    for (const lang of ['zh-CN', 'en-US']) {
      if ((await page.locator('html').getAttribute('lang')) !== lang) await page.locator('.lang').click()
      for (const mode of ['light', 'dark']) {
        await page.locator('.appearance select').selectOption(mode)
        for (const [i, theme] of themes.entries()) {
          await seals.nth(i).click()
          assert.equal(await page.locator('.site-root').getAttribute('data-theme'), theme)
          const field = page.locator('.journal-editor select')
          await field.selectOption('2')
          await field.focus()
          await page.waitForTimeout(12)
          const entries = await page.locator('.journal select.au-select').evaluateAll((els) =>
            els.map((el) => {
              const s = getComputedStyle(el),
                box = el.getBoundingClientRect()
              return {
                right: s.backgroundPositionX,
                size: s.backgroundSize,
                padding: parseFloat(s.paddingInlineEnd),
                appearance: s.appearance,
                width: box.width,
                h: box.height,
                icon: s.backgroundImage.startsWith('url('),
              }
            }),
          )
          assert.equal(entries.length, 2)
          for (const item of entries) {
            assert.ok(item.icon && item.appearance === 'none' && item.padding >= 44 && item.h >= 40)
            assert.match(item.right, /14px/)
          }
          observations.push({ width, lang, mode, i, theme, entries })
          if (theme === 'clover' && width === 375 && lang === 'zh-CN' && mode === 'light')
            await snap('.journal-editor .au-field:nth-child(2)', 'location')
          if (width === 1440 && lang === 'en-US' && mode === 'dark' && theme === 'sakura')
            await snap('.journal-tools', 'filters')
        }
      }
    }
  }
  await page.goto(base + '#/templates/inventory')
  await page.locator('.ax-edit').first().click()
  await snap('.au-dialog-head', 'dialog')
  await snap('.au-dialog .au-select', 'warehouse')
  await page.keyboard.press('Escape')
  await page.goto(base + '#/components/Select')
  await page.locator('.live select').evaluate((el) => {
    el.dir = 'rtl'
    el.style.width = '145px'
    el.options[0].textContent = 'A very long location name'
  })
  const hasClear = await page.locator('.live .au-pick-clear').count()
  const side = await page
    .locator('.live select')
    .evaluate((el) => [getComputedStyle(el).backgroundPositionX, getComputedStyle(el).paddingLeft])
  assert.ok(side[0].includes('14px') && side[1] === (hasClear ? '68px' : '44px'))
  await snap('.live select', 'rtl')
  await writeFile(join(out, 'metrics.json'), JSON.stringify(observations, null, 2))
  console.log(observations.length * 2, 'select measurements + RTL passed')
} finally {
  await ctx?.close()
  if (process.platform !== 'win32')
    for (let i = 0; i < 2; i++) {
      await new Promise((r) => setTimeout(r, 475))
      assert(
        !execFileSync('ps', ['-axo', 'command='], { encoding: 'utf8' }).includes(
          '--user-data-dir=' + profile,
        ),
      )
    }
  await rm(profile, { recursive: true, force: true })
}
