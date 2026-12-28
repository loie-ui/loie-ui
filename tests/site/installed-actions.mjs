// The public build has no private role files. Make a tiny, inert fixture
// with one on-demand action and one daily action for the real site host.
import assert from 'node:assert/strict'
import { encodeCharacterPack, decodeCharacterPack } from '../../packages/characters/dist/index.js'
import { pet } from '../wardrobe-consumer/directory-fixture.mjs'
import { withOfflineSite } from './offline-browser.mjs'

const { manifest, assets } = decodeCharacterPack(pet.file)
manifest.schema.minor = 4
manifest.optional.push('motion.v1', 'repertoire.v1', 'ambient.v1')
function clip(first) {
  const palette = new Uint8Array(1024)
  palette.set([first, 93, 168, 255, first + 1, 110, 172, 255], 4)
  const indices = new Uint8Array(32 * 32 * 12)
  for (let f = 0; f < 12; f++) indices.fill((f % 2) + 1, 1024 * f, 1024 * (f + 1))
  return { width: 32, height: 32, fps: 6, frames: 12, palette, indices }
}
const file = Buffer.from(
  encodeCharacterPack({
    manifest,
    assets,
    motion: {
      classic: { idle: clip(9), nod: clip(17), ribbon: clip(38) },
      chibi: { idle: clip(20) },
    },
  }),
)
await withOfflineSite(async (page, home) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto(home)
  page.setDefaultTimeout(6200)
  const trigger = page.locator('.site-open-actions')
  const dialog = page.locator('.site-actions-dialog[open]')
  const drawer = page.locator('.wardrobe-drawer[open]')
  const packs = page.locator('.open-packs')
  await packs.click()
  await drawer
    .locator('input[type=file]')
    .setInputFiles({ name: 'pine.aur', mimeType: 'application/octet-stream', buffer: file })
  const install = drawer.getByRole('button', { name: '安装并应用' })
  await install.click()
  await drawer.waitFor({ state: 'detached' })
  await page.locator('.site-corner[data-source=pack]').waitFor({ state: 'attached' })
  assert.equal(await trigger.count(), 0, 'Unapproved action access')
  await packs.click()
  const allow = drawer.getByRole('switch', { name: '本次播放动作', exact: true })
  await allow.check()
  await page.keyboard.press('Escape')
  await drawer.waitFor({ state: 'detached' })
  await trigger.waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  await trigger.click()
  await dialog.waitFor()
  assert.equal(await page.locator('.site-buddy:visible').count(), 0)
  assert.deepEqual(await dialog.getByRole('radio').allTextContents(), ['问候', '休息', '日常'])
  for (const [group, name] of [
    ['休息', 'idle'],
    ['日常', 'ribbon'],
    ['问候', 'nod'],
  ]) {
    await dialog.getByRole('radio', { name: group, exact: true }).click()
    assert.equal(await dialog.locator('button[data-move]').getAttribute('data-move'), name)
  }
  assert.equal(await dialog.locator('button[data-move]').count(), 1)
  const auto = dialog.getByRole('switch', { name: '随机待机' })
  await auto.uncheck()
  await dialog.locator('button[data-move=nod]').click()
  const pose = dialog.locator('canvas[data-clip=nod]')
  await pose.waitFor()
  await dialog.getByRole('button', { name: '暂停' }).click()
  const frame = () => pose.evaluate((c) => Array.from(c.getContext('2d').getImageData(0, 0, 1, 1).data))
  const paused = await frame()
  assert.equal(paused[3], 255)
  await page.waitForTimeout(340)
  assert.deepEqual(await frame(), paused)
  await dialog.getByRole('button', { name: '继续' }).click()
  await page.waitForFunction(() => !document.querySelector('.site-actions-dialog canvas[data-clip=nod]'))
  await dialog.getByRole('button', { name: '重播' }).click()
  await pose.waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  assert.equal(await trigger.evaluate((b) => document.activeElement === b), true)
  await trigger.click()
  await dialog.waitFor()
  assert.equal(await auto.isChecked(), false, 'Rotation choice was lost')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await dialog.waitFor({ state: 'detached' })
  await trigger.waitFor({ state: 'detached' })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await trigger.waitFor()
  assert.equal(await dialog.count(), 0, 'Closing actions must not auto-replay them')
  await packs.click()
  await allow.uncheck()
  await page.keyboard.press('Escape')
  await drawer.waitFor({ state: 'detached' })
  assert.equal(await trigger.count(), 0)
  assert.equal(await page.locator('.site-buddy canvas[data-clip]').count(), 0)
  console.log('PASS installed actions, permission, pause, replay, focus, reduced motion and revocation')
})
