import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { withOfflineSite } from './offline-browser.mjs'

const root = 'artifacts/preview'
const { entries } = JSON.parse(await readFile(join(root, 'templates/manifest.json'), 'utf8'))
const files = new Set()
await withOfflineSite(async (page, base) => {
  page.setDefaultTimeout(6600)
  await page.addInitScript(() => {
    const live = new Set()
    window.__outgoing = live
    const create = URL.createObjectURL.bind(URL),
      revoke = URL.revokeObjectURL.bind(URL)
    URL.createObjectURL = (value) => {
      const url = create(value)
      live.add(url)
      return url
    }
    URL.revokeObjectURL = (url) => {
      live.delete(url)
      revoke(url)
    }
  })
  let count = 0
  async function save(path) {
    const route = page.url()
    // Measure separate user actions. In the isolated browser a burst of 11
    // clicks in under a second delivered only 10 download events. Each link
    // here must still deliver its actual bytes on the first click.
    if (count) await page.waitForTimeout(160)
    console.log('checking', route.split('#').at(-1), path)
    const link = page.locator('a[download][href="./' + path + '"]').first()
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
    assert.equal(page.url(), route, 'Download navigated away from ' + route)
    assert.equal(download.suggestedFilename(), path.split('/').at(-1))
    assert.deepEqual(await readFile(await download.path()), await readFile(join(root, path)), path)
    await download.delete()
    files.add(path)
    count++
  }
  await page.goto(base + '#/ai')
  for (const path of [
    'ai/SKILL.md',
    'ai/context.json',
    'ai/manifest.json',
    'ai/charts.md',
    'templates/manifest.json',
    'templates/read-chat-stream.ts',
  ])
    await save(path)
  for (const [i, name] of ['pack-switcher', 'stream-and-choose', 'remote-table'].entries()) {
    await page.locator('.agent-start [role=radio]').nth(i).click()
    await save('ai/examples/' + name + '.tsx')
  }
  await save('ai/examples/remote-table.css')
  await page.goto(base + '#/components/Table')
  await save('templates/remote-table.tsx')
  await save('templates/remote-table.css')
  for (const item of entries) {
    await page.goto(base + item.route)
    await page.locator('main[data-template="' + item.id + '"]').waitFor()
    for (const file of item.files) await save('templates/' + file)
  }
  await page.waitForFunction(() => window.__outgoing?.size === 0)
  assert.equal(await page.locator('[data-offline-note]').count(), 0)
  console.log(
    'PASS',
    count,
    'downloads from',
    entries.length,
    'templates plus guides and examples,',
    files.size,
    'distinct local files, all object URLs revoked',
  )
})
