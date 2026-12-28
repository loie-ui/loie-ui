import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdtemp, mkdir, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { resolve, join, basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
const executablePath = process.env.AU_HEADLESS_SHELL
if (executablePath)
  assert.match(basename(executablePath), /^(chrome-headless-shell|headless_shell)(\.exe)?$/)
const profile = await mkdtemp(join(tmpdir(), 'aurelia-pickers-'))
const base = pathToFileURL(resolve('artifacts/preview/index.html')).href
const out = resolve('artifacts/interaction')
await mkdir(out, { recursive: true })
let ctx
const errors = []
try {
  ctx = await chromium.launchPersistentContext(profile, {
    executablePath,
    offline: true,
    headless: true,
    viewport: { width: 1360, height: 920 },
  })
  console.log(new Date().toISOString(), profile, 'via pipe')
  const p = ctx.pages()[0]
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) errors.push(m.text())
  })
  p.setDefaultTimeout(3500)
  const snap = async (n) => {
    await p.waitForTimeout(300)
    await p.screenshot({ path: join(out, n + '.png') })
  }
  const goto = async (route) => {
    await p.goto(base + '#/components/' + route)
    await p.waitForFunction(
      (r) => document.querySelector('article.details h1')?.textContent?.startsWith(r),
      route,
    )
  }
  const click = async (s) => p.locator(s).first().click()
  const pick = async (name) =>
    p.locator('.au-pick-popup [role=option]').filter({ hasText: name }).first().click()
  const esc = () => p.keyboard.press('Escape')
  const popup = p.locator('.au-pick-popup')
  async function checkMenu() {
    await popup.waitFor()
    const r = await popup.boundingBox(),
      s = p.viewportSize()
    assert(r.y >= 0 && r.x >= 0 && r.y + r.height <= s.height + 1 && r.x + r.width <= s.width + 1)
  }
  await p.goto(base + '#/home')
  await click('.journal-tools select')
  await checkMenu()
  await snap('menu')
  await pick('海岸')
  assert.equal(await p.locator('.journal-tools select').inputValue(), '2')
  await click('.density-control select')
  await checkMenu()
  await pick('大号')
  assert.equal(await p.locator('.site-root').getAttribute('data-size'), 'large')
  await click('.appearance select')
  await pick('深色')
  for (let i = 5, count = await p.locator('.seals button').count(); i < count; i++) {
    await p.locator('.seals button').nth(i).click()
    await p.locator('.scene img').evaluate((el) => el.decode())
    await p.mouse.move(1200, 280)
    await snap('theme-' + i)
  }
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.waitForSelector('.scene[data-motion=false]')
  await p.mouse.move(760, 140)
  assert.equal(await p.locator('.land').evaluate((el) => getComputedStyle(el).transform), 'none')
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await click('.density-control select')
  await pick('中号')
  await goto('MultiSelect')
  await click('.live select')
  await checkMenu()
  await pick('Forest')
  assert.deepEqual(
    await p.locator('.live select').evaluate((el) => Array.from(el.selectedOptions, (o) => o.value)),
    ['a', 'b', 'c'],
  )
  await pick('Meadow')
  await snap('multi')
  await esc()
  assert.equal(await popup.count(), 0)
  await goto('Cascader')
  await click('.live select')
  await pick('East')
  await pick('Cluster A')
  await checkMenu()
  await snap('cascader')
  await pick('Chat')
  assert.equal(await p.locator('.live select').inputValue(), '["east","a","chat"]')
  await goto('TreeSelect')
  await click('.live select')
  await click('.au-pick-expander')
  await pick('Chat')
  assert.equal(await p.locator('.live select').inputValue(), 'prod-chat')
  await goto('Drawer')
  await click('.case-demo > div > button.au-primary')
  await click('dialog[open] .case-demo button')
  assert.equal(await p.locator('dialog[open]').count(), 2)
  await click('dialog[open] dialog[open] select')
  await checkMenu()
  await snap('nested')
  await esc()
  assert.equal(await popup.count(), 0)
  for (const n of [2, 1]) {
    assert.equal(await p.locator('dialog[open]').count(), n)
    await esc()
    await p.waitForFunction(
      (expected) => document.querySelectorAll('dialog[open]').length === expected,
      n - 1,
    )
  }
  await goto('Button')
  await snap('actions')
  await p.goto(base + '#/components')
  await p.waitForSelector('.details .mini-hero')
  const codeSpace = await p
    .locator('.details>.au-d-code')
    .evaluateAll((els) => els[1].getBoundingClientRect().top - els[0].getBoundingClientRect().bottom)
  assert(codeSpace >= 20)
  await snap('spacing')
  await p.setViewportSize({ width: 375, height: 812 })
  await goto('Cascader')
  await click('.live select')
  await checkMenu()
  await pick('West')
  await checkMenu()
  await pick('Cluster C')
  await checkMenu()
  await snap('mobile-cascade')
  await pick('Vision')
  await goto('AttributeSelect')
  await click('.case-demo .au-attributes .au-multi-source')
  await checkMenu()
  await pick('在线')
  await esc()
  assert.equal(await p.locator('.case-result').count(), 0)
  assert.match(await p.locator('.case-demo output').innerText(), /2/)
  assert.deepEqual(errors, [])
  console.log(
    'PASS Menu, multi, tree, cascade, attribute, nested layers, desktop + mobile, appearance, reduced motion, spacing',
    codeSpace,
  )
} finally {
  await ctx?.close()
  for (let i = 0; i < 2; i++) {
    await new Promise((r) => setTimeout(r, 520))
    if (process.platform !== 'win32')
      assert(
        !execFileSync('ps', ['-axo', 'command='], { encoding: 'utf8' }).includes(
          '--user-data-dir=' + profile,
        ),
      )
  }
  await rm(profile, { recursive: true, force: true })
}
