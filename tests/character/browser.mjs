// Run against a previously built, trusted, six-slot local preview. This test
// never copies artwork to the repository, persists a draft or starts a server.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { basename, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { setTimeout as pause } from 'node:timers/promises'

if (!process.argv[2]) throw new Error('Usage: node tests/character/browser.mjs artifacts/<local-sample>')
const folder = resolve(process.argv[2])
const entry = pathToFileURL(join(folder, 'index.html')).href
const card = JSON.parse(await readFile(join(folder, 'pack/card.json'), 'utf8'))
assert.equal(card.media.length, 6, 'Expected the six-slot integration fixture')
const executablePath = process.env.AU_HEADLESS_SHELL
if (executablePath)
  assert.match(basename(executablePath), /^(?:chrome-headless-shell|headless_shell)(\.exe)?$/)
const profile = await mkdtemp(join(tmpdir(), 'au-character-preview-'))
const processes = () =>
  process.platform === 'win32'
    ? []
    : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' })
        .split('\n')
        .filter((line) => line.includes('--user-data-dir=' + profile))
        .map((line) => Number(line.trim().split(/\s+/)[0]))

async function pageCheck(ctx) {
  const page = ctx.pages()[0]
  page.setDefaultTimeout(5000)
  const failures = []
  page.on('request', (req) => {
    const url = new URL(req.url())
    if (url.protocol !== 'file:' && url.protocol !== 'data:')
      failures.push('Non-local request ' + url.protocol)
  })
  page.on('pageerror', (err) => failures.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(msg.text())
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const pet = page.locator('.au-companion')
  const picture = page.locator('.au-companion-portrait')
  const note = page.locator('#postcard-answer')
  const submit = page.locator('.reply button[type=submit]')
  const reply = async (kind, armor = false) => {
    const expected = (armor ? card.armorReplies : card.replies)[kind][0]
    await pet.locator('.au-companion-speech').getByText(expected, { exact: true }).waitFor()
    const safe = await pet.evaluate((el) => {
      const bubble = el.querySelector('.au-companion-speech').getBoundingClientRect()
      const figure = el.querySelector('.au-companion-figure').getBoundingClientRect()
      return bubble.bottom <= figure.top && bubble.left >= 0 && bubble.right <= innerWidth
    })
    assert.ok(safe, 'Feedback must not obscure the portrait or leave the viewport')
  }
  async function checkPortrait(slot) {
    await page.locator('img.au-companion-portrait[src$="/' + slot + '.png"]').waitFor()
    await picture.evaluate(async (img) => await img.decode())
    assert.ok(
      await picture.evaluate(
        (img) => img.naturalWidth > 0 && getComputedStyle(img).animationName === 'none',
      ),
    )
  }
  await page.goto(entry)
  await checkPortrait(card.motion?.chibi?.idle && !card.motion?.classic?.idle ? 'chibi' : 'classic')
  await page.goto(entry + '?look=classic')
  await checkPortrait('classic')
  await page.goto(entry + '?look=chibi')
  await checkPortrait('chibi')
  await button('打招呼').click()
  await reply('hello')
  await button('变身机甲').click()
  await checkPortrait('mecha-chibi')
  await page.getByText('正常比例', { exact: true }).click()
  await checkPortrait('mecha')
  await button('打招呼').click()
  await reply('hello', true)
  await button('解除机甲').click()
  await checkPortrait('classic')
  await button('休眠').click()
  assert.equal(await pet.getAttribute('data-action'), 'sleep')
  await pet.locator('.au-companion-figure').click()
  assert.equal(await pet.getAttribute('data-action'), 'idle')
  await submit.click()
  await reply('invalid')
  assert.equal(await note.evaluate((el) => document.activeElement === el), true)
  const draft = 'A draft kept in this tab'
  await note.fill(draft)
  await page.evaluate(() => {
    window.submitCount = 0
    document.querySelector('form').addEventListener('submit', () => window.submitCount++)
  })
  await button('下一张').click()
  await page.locator('.memory-photo[src$="/dusk.png"]').waitFor()
  await button('试用琥珀配色').click()
  assert.equal(await page.locator('.character-studio').getAttribute('data-theme'), 'amber')
  await button('关闭桌宠').click()
  assert.equal(await pet.count(), 0)
  await button('恢复角色配色').click()
  assert.equal(await pet.count(), 0)
  await button('开启桌宠').click()
  await checkPortrait('classic')
  await button('深色模式').click()
  await button('切换到英文').click()
  assert.equal(await note.inputValue(), draft)
  assert.equal(await page.evaluate(() => window.submitCount), 0)
  await button('Switch to Chinese').click()
  await submit.click()
  await reply('saved')
  assert.equal(await page.evaluate(() => window.submitCount), 1)
  assert.equal(await submit.isDisabled(), true)
  await button('变身机甲').click()
  const b = await submit.boundingBox()
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
  await reply('disabled', true)
  assert.equal(await page.evaluate(() => window.submitCount), 1)
  await button('悬浮桌宠').click()
  const figure = pet.locator('.au-companion-figure')
  const old = await figure.boundingBox()
  await page.mouse.move(old.x + old.width / 2, old.y + old.height / 2)
  await page.mouse.down()
  await page.mouse.move(72, 300, { steps: 16 })
  await page.mouse.up()
  assert.ok((await figure.boundingBox()).x < 200)
  await figure.press('ArrowRight')
  assert.ok((await figure.boundingBox()).x > 900)
  await button('收起桌宠').click()
  assert.equal(await picture.count(), 0)
  await button('展开桌宠').click()
  await checkPortrait('mecha')
  await page.setViewportSize({ width: 390, height: 860 })
  await page.locator('.au-companion[data-placement=inline]').waitFor()
  await button('解除机甲').click()
  await checkPortrait('classic')
  await button('打招呼').click()
  await reply('hello')

  let checks = 0
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const lang of ['zh-CN', 'en-US']) {
    if (lang === 'en-US') await button('切换到英文').click()
    for (const mode of ['dark', 'light']) {
      const root = page.locator('.character-studio')
      if ((await root.getAttribute('data-mode')) !== mode)
        await page.locator('.studio-tools button').last().click()
      for (const [i, size] of ['small', 'medium', 'large'].entries()) {
        await page.locator('.studio-meta .au-segmented button').nth(i).click()
        assert.equal(await root.getAttribute('data-size'), size)
        assert.equal(await root.getAttribute('data-mode'), mode)
        assert.equal(await root.getAttribute('lang'), lang)
        for (const width of [320, 375, 450, 451, 540, 768, 776, 820, 1000, 1024, 1259, 1260, 1440]) {
          await page.setViewportSize({ width, height: 860 })
          const result = await page.evaluate(() => {
            const visible = Array.from(document.querySelectorAll('button,input')).filter(
              (el) => el.getClientRects().length,
            )
            const bad = []
            for (const el of visible) {
              el.scrollIntoView({ block: 'center', behavior: 'instant' })
              const rect = el.getBoundingClientRect()
              if (
                rect.width < 24 ||
                rect.height < 24 ||
                rect.right > innerWidth + 1 ||
                rect.left < -1 ||
                ![0.25, 0.5, 0.75].every((f) =>
                  el.contains(
                    document.elementFromPoint(rect.x + rect.width * f, rect.y + rect.height / 2),
                  ),
                )
              )
                bad.push([
                  el.getAttribute('aria-label') || el.textContent || el.tagName,
                  Math.round(rect.width),
                  Math.round(rect.height),
                ])
            }
            return { overflow: document.documentElement.scrollWidth - innerWidth, bad }
          })
          if (result.overflow > 1 || result.bad.length)
            failures.push({ lang, mode, size, width, ...result })
          checks++
        }
      }
    }
  }
  assert.equal(await note.inputValue(), draft)
  assert.equal(await page.evaluate(() => window.submitCount), 1)
  assert.equal(failures.length, 0, JSON.stringify(failures.slice(0, 4)))
  console.log('PASS', checks, 'viewport/locale/mode/size combinations with center and side hit tests')
  console.log(
    'PASS 4 portraits, 2 scenes, rest, feedback, drag, keyboard, pin, hide, theme switch and one submission',
  )
}

let ctx
try {
  console.log(new Date().toISOString(), process.pid, profile, 'offline pipe')
  ctx = await chromium.launchPersistentContext(profile, {
    headless: true,
    executablePath,
    offline: true,
    serviceWorkers: 'block',
    viewport: { width: 1440, height: 970 },
  })
  console.log(ctx.browser().version(), processes())
  await pageCheck(ctx)
} finally {
  await ctx?.close()
  if (process.platform !== 'win32') {
    for (const wait of [200, 500]) {
      await pause(wait)
      assert.deepEqual(processes(), [])
    }
  }
  await rm(profile, { force: true, recursive: true })
}
