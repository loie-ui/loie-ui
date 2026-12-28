import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
const roster = JSON.parse(await readFile('site/cast/roster.json', 'utf8'))
const entries = JSON.parse(await readFile('site/cast/catalog.json', 'utf8')).entries
const marks = [
  'klee',
  'venti',
  'zhongli',
  'ganyu',
  'ayaka-jk',
  'nahida',
  'keqing',
  'furina',
  'firefly-jk',
]
export async function checkRoles(page, site, report, folder) {
  const live = site.startsWith('https:')
  const pass = (what) => {
    report.cases.push(what)
    console.log('PASS', what)
  }
  const shot = async (name) => {
    if (!folder) return
    await page.mouse.move(2, 2)
    await page.screenshot({ path: join(folder, name + '.jpg'), quality: 92 })
  }
  page.setDefaultTimeout(live ? 35000 : 11000)
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('response', (r) => {
    if (!r.url().startsWith(site) || r.status() >= 400)
      report.errors.push([r.status(), r.url().split('/').at(-1)])
  })
  page.on('request', (r) => {
    if (r.url().startsWith(site)) report.requests.push(r.url().slice(site.length))
  })
  const transfers = () => report.requests.filter((s) => s.endsWith('.aur'))
  const header = page.locator('header .open-packs')
  const drawer = page.locator('.wardrobe-drawer[open]')
  const film = page.locator('.switch-teaser')
  const draft = page.locator('.live-add input')
  const all = page.locator('.cast-all')
  const hero = page.locator('.welcome-portrait')
  const corner = page.locator('.site-corner')
  const top = async () => {
    // Release the editor before returning to the chooser. A pending focus
    // scroll would instead put the next section under the test pointer.
    await page.evaluate(async () => {
      if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur()
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
    await page.waitForFunction(() => scrollY === 0)
  }
  const face = (id) => page.locator('button[data-cast="' + id + '"]')
  const item = (id) => page.locator('.wardrobe-entry[data-identity="' + id + '"]')
  const ready = async (role, variant = 'classic') => {
    await page.waitForFunction(
      ({ hash, variant, moving }) => {
        const c = document.querySelector('.site-corner')
        const buddy = c?.querySelector('.site-buddy')
        const canvas = buddy?.querySelector('canvas')
        if (
          !buddy ||
          c.dataset.identity !== hash ||
          buddy.dataset.variant !== variant ||
          !buddy.getBoundingClientRect().width ||
          getComputedStyle(buddy).visibility !== 'visible'
        )
          return false
        if (moving)
          return (
            canvas?.width === 256 && !!canvas.dataset.clip && getComputedStyle(canvas).opacity === '1'
          )
        const img = buddy.querySelector('img.au-companion-portrait')
        return !!img && img.complete && img.naturalWidth > 0
      },
      { hash: role.half, variant, moving: role.animated },
    )
    assert.equal(await corner.count(), 1)
    assert.equal(await page.locator('.site-buddy').getAttribute('aria-label'), role.name[0])
    if (role.id !== 'xiaobaici') {
      await hero.evaluate((image) => image.decode())
      assert.equal(await hero.getAttribute('alt'), role.name[0])
    }
  }
  await page.goto(site)
  await hero.evaluate((image) => image.decode())
  // Clicking a still-moving control can cause the browser driver to center
  // it over the film. At that scroll position the companion must yield.
  // Start this case at the settled hero and check the poster boundary below.
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.waitForFunction(() =>
    document
      .querySelector('.welcome-intro')
      ?.getAnimations()
      .every((a) => a.playState === 'finished'),
  )
  await page.locator('.site-buddy canvas[data-clip=idle]').waitFor()
  assert.equal(await page.locator('.site-buddy').getAttribute('aria-label'), '小白瓷')
  assert.equal(await page.locator('meta[name="loie-catalog"]').getAttribute('content'), '1.1.0')
  assert.equal(await face('deepseek').count(), 1)
  assert.equal(await film.getAttribute('href'), '#/welcome/switch')
  assert.deepEqual(transfers(), [])
  assert(!report.requests.some((n) => n.startsWith('cast/') && n.endsWith('.png')))
  pass('default character and no pack or extra action downloads')
  await draft.fill('周六一起去看海')
  await top()
  await face('firefly-jk').click()
  assert.equal(
    await page.evaluate(() => window.scrollY),
    0,
    'The hero switch should leave the viewport at the top',
  )
  await ready(roster.find((r) => r.id === 'firefly-jk'))
  await shot('hero-firefly')
  await page.evaluate(() => {
    const poster = document.querySelector('.switch-player').getBoundingClientRect()
    scrollBy({ top: poster.top - innerHeight + 90, behavior: 'instant' })
  })
  await page.waitForFunction(() => {
    const movie = document.querySelector('.switch-player').getBoundingClientRect()
    const pet = document.querySelector('.site-buddy')
    const r = pet.getBoundingClientRect()
    return (
      movie.top < innerHeight - 78 &&
      r.width > 0 &&
      r.bottom <= movie.top &&
      getComputedStyle(pet).visibility === 'visible'
    )
  })
  await top()
  await page.locator('.welcome-watch').click()
  await page.waitForFunction(
    () => document.querySelector('.welcome-actor canvas')?.dataset.clip === 'password',
  )
  await shot('password')
  assert.equal(await draft.inputValue(), '周六一起去看海')
  await top()
  await face('deepseek').click()
  await ready(roster.find((r) => r.id === 'deepseek'))
  await shot('hero-deepseek')
  assert.equal(await draft.inputValue(), '周六一起去看海')
  pass('actual role switch with password feedback and unchanged draft')
  const beforeGallery = report.requests.length
  await all.click()
  await page.locator('.cast-picker').waitFor()
  assert.equal(await page.locator('.cast-pick').count(), 25)
  await page.getByRole('button', { name: '有动作', exact: true }).click()
  assert.equal(await page.locator('.cast-pick').count(), 11)
  await page.getByRole('button', { name: '全部', exact: true }).click()
  await page.locator('.cast-search input').fill('白月魁')
  assert.equal(await page.locator('.cast-pick').count(), 2)
  await page.locator('.cast-search input').fill('')
  await page.locator('.cast-style button').last().click()
  const stills = report.requests
    .slice(beforeGallery)
    .filter((n) => /^cast\/.+-(?:classic|chibi)\.png$/.test(n))
  assert.deepEqual(stills, [], 'Opening both styles should not fetch full sized portraits')
  await page.locator('.cast-pick[data-id="ayaka-jk"]').click()
  await ready(
    roster.find((r) => r.id === 'ayaka-jk'),
    'chibi',
  )
  await all.click()
  await page.locator('.cast-style button').first().click()
  await page.locator('.cast-pick[data-id="xiaobaici"]').click()
  await ready(roster[0])
  pass('25 looks, motion filter, two outfits and a chibi preview')
  for (const role of roster) {
    await all.click()
    await page.locator('.cast-pick[data-id="' + role.id + '"]').click()
    await ready(role)
    assert.equal(
      await page.locator('.site-root').getAttribute('data-theme'),
      'external--' + role.manifest.publisher + '--' + role.manifest.id,
    )
    assert.equal(await draft.inputValue(), '周六一起去看海')
    assert.equal(await face('deepseek').count(), 1)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true)
  }
  assert.deepEqual(transfers(), [])
  pass('all 25 named heroes and their corner companions with no install')
  for (const [index, id] of marks.entries()) {
    await page.locator('.welcome-themes button').nth(index).click()
    await ready(roster.find((r) => r.id === id))
  }
  await page.locator('.welcome-themes button').last().click()
  await page.locator('.site-corner[data-source="default"] .site-buddy').waitFor()
  pass('nine theme-to-character pairs and a neutral reset')
  await header.click()
  await drawer.waitFor()
  await drawer.locator('.cast-editions').waitFor()
  assert.equal(await drawer.locator('.wardrobe-entry').count(), 25)
  await shot('catalog')
  for (const frame of ['half', 'full']) {
    await drawer
      .locator('.cast-editions button')
      .nth(frame === 'half' ? 0 : 1)
      .click()
    const paths = await drawer
      .locator('.cast-files a[download]')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href')))
    assert.deepEqual(
      paths,
      roster.map((r) => './character-packs/' + r[frame] + '.aur'),
    )
  }
  assert.equal(await drawer.locator('a[href$=".zip"]').count(), 0)
  await drawer.locator('.cast-editions button').first().click()
  assert.equal(await drawer.locator('a[href$=".zip"]').count(), 2)
  await drawer.locator('.wardrobe-directory input').first().fill('流萤')
  assert.equal(await drawer.locator('.wardrobe-entry').count(), 1)
  await item('firefly-jk')
    .getByRole('button', { name: /在官网试用/ })
    .click()
  await drawer.waitFor({ state: 'detached' })
  await ready(roster.find((r) => r.id === 'firefly-jk'))
  assert.deepEqual(transfers(), [])
  pass('all 50 exact file links, HD links and one-click trial')
  await header.click()
  const whale = roster.find((r) => r.id === 'deepseek')
  await item('deepseek').getByRole('button', { name: /预览/ }).click()
  const install = drawer.getByRole('button', { name: '安装并应用', exact: true })
  await install.waitFor()
  assert.deepEqual(transfers(), ['character-packs/' + whale.half + '.aur'])
  const motion = drawer.getByRole('switch', { name: /本次允许播放此版本/ })
  assert(!(await motion.isChecked()))
  await motion.check()
  await install.click()
  await drawer.waitFor({ state: 'detached' })
  await page.waitForFunction(() => {
    const d = document.querySelector('.site-corner')
    return d?.dataset.source === 'pack' && d.querySelector('canvas')?.width === 256
  })
  assert.equal(await draft.inputValue(), '周六一起去看海')
  assert.equal(await corner.getAttribute('data-identity'), whale.half)
  await page.locator('header .site-open-actions').click()
  await page.locator('.site-actions-dialog').waitFor()
  await shot('actions')
  await page.keyboard.press('Escape')
  await page.locator('.site-actions-dialog').waitFor({ state: 'detached' })
  pass('real verified file, explicit permission and matching HD sheet')
  await page.setViewportSize({ width: 390, height: 844 })
  await face('ganyu').click()
  await ready(roster.find((r) => r.id === 'ganyu'))
  await shot('mobile-ganyu')
  assert.equal(await draft.inputValue(), '周六一起去看海')
  await page.goto(site + '#/pets')
  await page.locator('.pet-stage .au-companion').waitFor()
  assert.equal(await page.locator('.pet-stage .au-companion').getAttribute('aria-label'), '甘雨')
  await page.locator('.pet-form input').fill('still here')
  await face('deepseek').click()
  await page.waitForFunction(() =>
    document.querySelector('.pet-stage .au-companion')?.getAttribute('aria-label')?.includes('DeepSeek'),
  )
  assert.equal(await page.locator('.pet-form input').inputValue(), 'still here')
  await shot('pet-view')
  assert.equal(await page.locator('.site-corner').count(), 0)
  assert.equal(new Set(entries.map((e) => e.fingerprint)).size, 50)
  pass('return from installed pack, narrow screen, pets page and preserved note')
}
