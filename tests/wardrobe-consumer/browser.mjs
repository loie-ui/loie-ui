import assert from 'node:assert/strict'
// Generate data in memory. No catalog entry, personal art or private fixture
// is needed to test actual decoding through the installed package.
import { encodeCharacterPack } from '../../packages/characters/dist/index.js'
import { pathToFileURL } from 'node:url'
import { withOfflineSite } from '../site/offline-browser.mjs'

function colors(bg, text) {
  return {
    bg,
    surface: bg,
    text,
    muted: text,
    primary: text,
    'on-primary': bg,
    gold: text,
    accent: text,
    soft: bg,
    line: text,
    success: text,
    danger: text,
    focus: text,
  }
}
function entry(id, name, hasPet) {
  const light = colors('#ffffff', '#204051')
  const portrait = {
    width: 2,
    height: 2,
    pixels: Uint8Array.from([12, 58, 83, 255, 0, 0, 0, 0, 0, 0, 0, 0, 42, 95, 75, 255]),
  }
  const buffer = encodeCharacterPack({
    manifest: {
      format: 'aurelia.character',
      schema: { major: 1, minor: 0 },
      publisher: 'example',
      id,
      version: '1.0.0',
      name,
      author: 'Example',
      license: 'private-preview',
      required: ['palette.v1'],
      optional: hasPet ? ['portrait.v1'] : [],
      appearance: { light, dark: colors('#172233', '#ffffff'), motif: 'leaf', radiusPx: 10 },
    },
    assets: hasPet ? { chibi: portrait, classic: portrait } : {},
  })
  return {
    key: 'example/' + id,
    name,
    hasPet,
    swatches: [light.primary, light.soft, light.gold],
    data: buffer,
  }
}
const palette = entry('grove', ['松林样本', 'Grove example'], false)
const pet = entry('pixel', ['方格样本', 'Pixel example'], true)
function fileFor(item) {
  return { name: 'sample.aur', mimeType: 'application/octet-stream', buffer: Buffer.from(item.data) }
}

export async function checkWardrobe(file) {
  const target = pathToFileURL(file).href
  await withOfflineSite(async (page) => {
    const errors = []
    page.on('console', (line) => {
      if (line.type() === 'error') errors.push(line.text())
    })
    const button = (name) => page.getByRole('button', { name, exact: true })
    const choice = (name) => page.getByRole('radio', { name, exact: true })
    const workspace = page.locator('#workspace')
    const draft = page.locator('#draft')
    const canvas = page.locator('#pet canvas')
    const input = page.locator('input[type=file]')
    const install = button('安装并应用')
    const count = (n) => page.getByRole('heading', { name: '已安装 · ' + n, exact: true }).waitFor()
    const text = '工单 42 仍在编辑'
    async function verifyDraft() {
      assert.equal(await draft.inputValue(), text)
      assert.ok(
        await draft.evaluate((node) => node === window.originalDraft),
        'The host remounted its draft',
      )
    }
    async function open(n) {
      await button('换装').click()
      await count(n)
      await page.locator('input[type=file]:enabled').waitFor({ state: 'attached' })
    }
    async function preview(entry) {
      await input.setInputFiles(fileFor(entry))
      await install.waitFor()
      await page.getByText(entry.name[0], { exact: true }).first().waitFor()
      assert.equal(await page.getByRole('alert').count(), 0)
      assert.ok(await choice('仅本次使用').isChecked())
    }
    async function applied(entry) {
      const id = 'external--' + entry.key.replace('/', '--')
      await page.waitForFunction((id) => document.getElementById('workspace').dataset.theme === id, id)
      assert.equal(
        await workspace.evaluate((root) =>
          getComputedStyle(root).getPropertyValue('--au-primary').trim().toLowerCase(),
        ),
        entry.swatches[0].toLowerCase(),
      )
      if (entry.hasPet) {
        const installed = page.locator('#pet').getByRole('group', { name: entry.name[0], exact: true })
        await installed.waitFor()
        assert.equal(await installed.getAttribute('data-variant'), 'classic')
        assert.equal(await installed.getByRole('button', { name: '变身机甲' }).count(), 0)
        await canvas.waitFor()
        await page.waitForFunction(() => {
          const node = document.querySelector('#pet canvas')
          // The canvas can have a CSS box before React commits its bitmap.
          if (!node?.width || !node.height) return false
          const rgba = node.getContext('2d').getImageData(0, 0, node.width, node.height).data
          return (
            rgba.some((v, i) => i % 4 === 3 && v >= 250) && rgba.some((v, i) => i % 4 === 3 && v === 0)
          )
        })
      } else assert.equal(await canvas.count(), 0)
    }
    async function neutral() {
      await page.locator('#workspace[data-theme=neutral]').waitFor()
      assert.equal(await page.locator('#pet').count(), 0)
    }
    await page.goto(target)
    await draft.fill(text)
    await open(0)
    await preview(palette)
    await choice('在此浏览器保留').check()
    await button('取消预览').click()
    await install.waitFor({ state: 'hidden' })
    await count(0)
    await neutral()
    await preview(palette)
    await install.click()
    await applied(palette)
    await verifyDraft()
    await open(1)
    await input.setInputFiles({
      name: 'damaged.aur',
      mimeType: 'application/octet-stream',
      buffer: Buffer.alloc(256),
    })
    const error = page.getByRole('alert')
    await error.waitFor()
    assert.match(await error.innerText(), /角色包/)
    assert.equal(await install.count(), 0)
    await count(1)
    await applied(palette)
    await verifyDraft()
    await preview(pet)
    await button('取消预览').click()
    await page.reload()
    await open(0)
    await neutral()
    console.log('PASS cancelled save, session-only application, bad file, retry and reload')

    await page.setViewportSize({ width: 390, height: 844 })
    await preview(pet)
    await choice('在此浏览器保留').check()
    await install.click()
    await applied(pet)
    await page.reload()
    await applied(pet)
    await page.goto(target + '?other#second')
    await open(0)
    await neutral()
    assert.equal(await page.getByRole('switch', { name: '在此浏览器保留' }).isChecked(), false)
    await page.goto(target)
    await applied(pet)
    await draft.fill(text)
    await button('恢复默认').click()
    await neutral()
    await verifyDraft()
    await open(1)
    await button('查看').click()
    await button('应用').click()
    await applied(pet)
    await open(1)
    await button('卸载').click()
    await button('取消').click()
    await count(1)
    await applied(pet)
    await button('卸载').click()
    await button('确定').click()
    await count(0)
    await neutral()
    await verifyDraft()
    await page.reload()
    await open(0)
    await neutral()
    assert.deepEqual(errors, [])
    console.log(
      'PASS mobile preview, persisted portrait, isolated namespaces, reset, uninstall and draft',
    )
  })
}
