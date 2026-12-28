import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { withOfflineSite } from './offline-browser.mjs'

await withOfflineSite(async (page, target) => {
  const nav = (path) => page.locator('header.top nav a[href="#/' + path + '"]').click()
  const field = (name) => page.getByLabel(name, { exact: true }).first()
  await page.goto(target + '#/home')
  await field('标题').fill('还没有保存')
  await field('正文').fill('保留第一行\n也保留第二行')
  await field('搜索手记').fill('小径')
  const before = await page.evaluate(() => localStorage.getItem('aurelia.demo.journal.v1'))
  await nav('components')
  await page.locator('.guide').waitFor()
  await page.goto(target + '#/home')
  assert.equal(await field('标题').inputValue(), '还没有保存')
  assert.equal(await field('正文').inputValue(), '保留第一行\n也保留第二行')
  assert.equal(await field('搜索手记').inputValue(), '小径')
  assert.equal(await page.evaluate(() => localStorage.getItem('aurelia.demo.journal.v1')), before)
  assert.match(await page.title(), /Loie UI/)
  await page.locator('.seals button[aria-label="中性"]').click()
  assert.equal(await page.locator('.journal .au-charm').count(), 0)
  await page
    .locator('.panorama')
    .first()
    .evaluate((e) => e.decode())
  assert.equal(await field('标题').inputValue(), '还没有保存')
  await page.locator('.journal-editor .au-card-title button').click()
  await nav('components')
  await page.goto(target + '#/home')
  await page.locator('.journal').waitFor()
  assert.equal(await page.locator('.journal-editor').count(), 0)
  await page.reload()
  assert.notEqual(await field('标题').inputValue(), '还没有保存')
  await page.goto(target + '#/components/Rate')
  const star = page.locator('.live .au-rate input').first()
  await star.waitFor({ state: 'attached' })
  assert.deepEqual(
    await star.evaluate((input) => {
      // The visible disabled state belongs to the star, not the native radio.
      input.disabled = true
      return [input, input.nextElementSibling].map((part) => getComputedStyle(part).opacity)
    }),
    ['0', '0.52'],
  )
  await page.goto(target + '#/components/ShowChoices')
  const props = page.locator('.props')
  await props.waitFor()
  const count = await props.locator('tbody tr').count()
  assert.ok(count > 8)
  const filter = page.locator('.api-search input').first()
  await filter.fill('onReselect')
  assert.equal(await props.locator('tbody tr').count(), 1)
  assert.match(await props.innerText(), /重选|选择|重新/)
  await page.locator('button.lang').click()
  assert.match(await props.innerText(), /again|reselect|reopen/i)
  await filter.fill('nonexistentproperty')
  assert.equal(await props.locator('tbody tr').count(), 0)
  await page.locator('.api-no-match button').click()
  assert.equal(await props.locator('tbody tr').count(), count)
  const fit = async () =>
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'page overflow ' + page.url(),
    )
  for (const width of [320, 375, 768, 1200]) {
    await page.setViewportSize({ width, height: 780 })
    await fit()
    assert.ok(await props.evaluate((table) => table.scrollWidth <= table.parentElement.clientWidth + 1))
    if (width <= 375) {
      const ratio = await props
        .locator('tbody th')
        .first()
        .evaluate((cell) => cell.clientWidth / cell.parentElement.clientWidth)
      assert.ok(ratio > 0.8, 'Mobile property names should have a full line')
    }
  }
  await nav('ai')
  for (const name of [
    'en-US/characters.md',
    'en-US/wardrobe.md',
    'en-US/useNotification.md',
    'character-errors.json',
  ]) {
    const item = page.locator('a[href="./ai/' + name + '"]').first()
    await item.waitFor({ state: 'visible' })
    assert.ok((await readFile(resolve('artifacts/preview/ai', name))).length > 100)
  }
  const guide = page.locator('main pre').filter({ hasText: 'CharacterWardrobe' })
  await guide.waitFor()
  assert.match(await guide.innerText(), /ai\/en-US\/wardrobe\.md/)
  await nav('templates')
  await page.locator('a[href="#/workbench"]').first().click()
  await page.getByRole('heading', { name: 'My tasks' }).waitFor()
  assert.equal(await page.locator('.site-root').getAttribute('data-theme'), 'neutral')
  const symbol = page.locator('.loie-task-heading svg')
  const neutral = await symbol.innerHTML()
  await page.locator('button.lang').click()
  await page.getByRole('heading', { name: '我的待办' }).waitFor()
  await page.locator('.seals button[aria-label="四叶绯红"]').click()
  assert.notEqual(await symbol.innerHTML(), neutral)
  await page.locator('.seals button[aria-label="中性"]').click()
  assert.equal(await symbol.innerHTML(), neutral)
  await fit()
})
console.log('PASS draft and filters, neutral, bilingual API search, reference links, starter')
