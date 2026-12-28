// Run after building the library and the offline website. No personal files
// enter this test, and an existing preview is never removed or overwritten.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdtemp, readFile, writeFile, rm, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { pet } from '../wardrobe-consumer/directory-fixture.mjs'
import { withOfflineSite } from '../site/offline-browser.mjs'

const scratch = await mkdtemp(join(tmpdir(), 'loie-preview-input-'))
const name = 'trial-' + randomUUID()
const folder = resolve('artifacts/personal-previews', name)
const pagePath = join(folder, 'index.html')
const stamp = async (path) =>
  createHash('sha256')
    .update(await readFile(path))
    .digest('hex')
const baseline = () =>
  Promise.all(['index.html', 'personal.html', 'app.js'].map((path) => stamp('artifacts/preview/' + path)))
const run = (path, ...extra) =>
  execFileSync(process.execPath, ['scripts/personal-preview.mjs', path, '--name', name, ...extra], {
    encoding: 'utf8',
    timeout: 60000,
    stdio: 'pipe',
  })
let owned = false
try {
  const before = await baseline()
  const path = join(scratch, 'pine.aur')
  await writeFile(path, pet.file, { flag: 'wx' })
  const label = '我的试用 & "松"'
  const created = run(path, '--zh', label)
  owned = true
  const result = JSON.parse(created.trim().split('\n').at(-1))
  assert.equal(result.fingerprint, pet.entry.fingerprint)
  assert.equal(resolve(result.output), pagePath)
  assert.equal(result.published, false)
  if (process.platform !== 'win32') {
    assert.equal((await stat(folder)).mode & 0o077, 0)
    assert.equal((await stat(pagePath)).mode & 0o077, 0)
  }
  const hash = await stamp(pagePath)
  assert.throws(() => run(path), /Preview already exists/)
  assert.equal(await stamp(pagePath), hash)
  assert.deepEqual(await baseline(), before)
  await withOfflineSite(async (page, publicPage) => {
    const outgoing = []
    page.on('request', (request) => {
      if (/^https?:/.test(request.url())) outgoing.push(request.url())
    })
    page.setDefaultTimeout(6000)
    await page.goto(pathToFileURL(pagePath).href)
    const open = page.locator('.open-packs')
    const panel = page.locator('.wardrobe-drawer[open]')
    const box = panel.locator('.wardrobe-try')
    const shortcut = panel.getByRole('button', { name: label, exact: true })
    const mark = () => page.locator('.site-root').getAttribute('data-theme')
    const beforePack = await mark()
    await open.click()
    await shortcut.waitFor()
    assert.equal(await box.count(), 0)
    await shortcut.click()
    await box.waitFor()
    assert.ok((await box.innerText()).includes(pet.entry.name[0]))
    assert.ok((await box.textContent()).includes(pet.entry.fingerprint))
    assert.match(await box.locator('.wardrobe-caution').first().textContent(), /未经认证/)
    assert.equal(await mark(), beforePack)
    await panel.getByRole('button', { name: '取消预览' }).click()
    await shortcut.waitFor()
    assert.equal(await mark(), beforePack)
    await shortcut.click()
    await panel.getByRole('button', { name: '安装并应用' }).click()
    await panel.waitFor({ state: 'detached' })
    await page.locator('.site-corner[data-source=pack] .au-companion-pixels').waitFor()
    assert.notEqual(await mark(), beforePack)
    await page.goto(publicPage)
    await open.click()
    await panel.waitFor()
    assert.equal(await shortcut.count(), 0)
    assert.equal(await page.locator('#loie-local-pack').count(), 0)
    assert.deepEqual(outgoing, [])
  })
  console.log('PASS isolated private demo, source notice, consent, restore, no changes to offline pages')
} finally {
  await rm(scratch, { recursive: true, force: true })
  if (owned) await rm(folder, { recursive: true, force: true })
}
