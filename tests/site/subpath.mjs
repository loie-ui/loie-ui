import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// External links may be followed by the reader. Every automatic request
// and every non-anchor resource must still stay inside the project path.
const repo = 'https://github.com/loie-ui/loie-ui'
const allowedLinks = new Set([
  repo,
  repo + '-packs',
  repo + '/blob/main/NOTICE.md#companions',
  'https://creativecommons.org/licenses/by-nc-sa/4.0/',
])
// Exercise real browser navigation with a project prefix, without a SPA
// fallback. An accidental "/assets/..." or "/templates/..." must fail here.
export async function checkProjectSite(page, base, { withPlanner = false } = {}) {
  const failures = []
  const requests = []
  const manifest = JSON.parse(await readFile('dist/templates/manifest.json', 'utf8'))
  let downloads = 0,
    references = 0,
    routes = 0
  const verify = (response) => {
    const uri = response.url()
    if (uri.startsWith(base)) requests.push(uri.slice(base.length))
    if (uri.startsWith('http') && (!uri.startsWith(base) || response.status() >= 400))
      failures.push([response.status(), uri])
  }
  page.on('response', verify)
  try {
    for (const [name, selector] of [
      ['welcome', '.welcome-hero'],
      ['home', '.journal-editor textarea'],
      ['charts', '.lc-card canvas'],
      ['templates', '.template-list img'],
      ['templates/playground', '.loie-lab'],
      ['templates/analytics', '.lx-an-trend canvas'],
      ['templates/assets', '.lx-assets'],
      ['templates/kanban', '.lk-board'],
      ['templates/schedule', '.ls-schedule'],
      ['templates/community', '.ax-community'],
      ['templates/blog', '.ax-blog'],
      ['templates/portfolio', '.ax-portfolio'],
      ['templates/knowledge', '.ax-knowledge'],
      ['workbench', '.loie-task-entry'],
      ['components/ChatTranscript', '.au-transcript'],
      ['templates/inventory', 'main.example table'],
      ['templates/copilot', '.au-copilot'],
      ['ai', '.ai-grid'],
      ['pets', '.pet-stage'],
    ]) {
      const location = base + '#/' + name
      await page.goto(location)
      await page.locator(selector).first().waitFor()
      await page.reload()
      await page.locator(selector).first().waitFor()
      assert.equal(page.url(), location)
      routes++
      if (name === 'welcome') {
        await page.locator('.welcome-portrait').evaluate((image) => image.decode())
        if (withPlanner) {
          const input = page.locator('.live-add input')
          await input.fill('Stay on this page')
          await page.locator('.welcome-themes button').last().click()
          assert.equal(await input.inputValue(), 'Stay on this page')
        }
        assert.ok(
          !requests.some((path) => /chart-(engine|renderer)-|\.(webm|mp4)$/.test(path)),
          'Landing page must not preload chart engines or the videos',
        )
      }
      if (name === 'charts') {
        assert.ok(requests.some((path) => path.startsWith('assets/chart-engine-')))
        assert.ok(requests.some((path) => path.startsWith('assets/chart-renderer-')))
      }
      const repository = page.locator('header .repository-link')
      assert.equal(await repository.getAttribute('href'), repo)
      assert.equal(await repository.getAttribute('target'), '_blank')
      assert.match(await repository.getAttribute('rel'), /\bnoopener\b/)
      const links = await page
        .locator('a[href], img[src], link[rel=stylesheet], script[src]')
        .evaluateAll((nodes) =>
          nodes
            .map((element) => ({ url: element.href || element.src, anchor: element.matches('a[href]') }))
            .filter(({ url }) => url?.startsWith('http')),
        )
      for (const { url, anchor } of links)
        assert.ok(
          url.startsWith(base) || (anchor && allowedLinks.has(url)),
          name + ' unexpectedly includes ' + url,
        )

      const example = manifest.entries.find((row) => row.route === '#/' + name)
      if (example || name === 'ai') {
        const files = name === 'ai' ? ['read-chat-stream.ts'] : example.files
        for (const file of files) {
          const link = page.locator('a[download][href="./templates/' + file + '"]').first()
          const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
          assert.equal(download.suggestedFilename(), file.split('/').at(-1))
          assert.deepEqual(
            await readFile(await download.path()),
            await readFile(
              join(
                name === 'ai' || name === 'templates/copilot'
                  ? 'packages/ui/ai/examples'
                  : 'site/public/templates',
                file,
              ),
            ),
          )
          await download.delete()
          downloads++
        }
      }
      if (name === 'ai') {
        for (const path of [
          'zh-CN/useChatStream.md',
          'en-US/useChatStream.md',
          'examples/pack-switcher.tsx',
          'examples/stream-and-choose.tsx',
          'examples/remote-table.tsx',
          'examples/remote-table.css',
          'context.json',
          'recipes.json',
          'manifest.json',
          'charts.md',
          'charts-notice.md',
          'SKILL.md',
        ]) {
          const response = await page.request.get(base + 'ai/' + path)
          assert.equal(response.status(), 200, path)
          assert.deepEqual(await response.body(), await readFile(join('dist/ai', path)))
          references++
        }
      }
    }
    if (withPlanner) {
      await checkCompanions(page, base, requests)
      await checkSwitchFilm(page, base, requests)
    }
    assert.deepEqual(failures, [])
    assert.equal(
      downloads,
      manifest.entries.reduce((n, row) => n + row.files.length, 1),
    )
    console.log(
      'PASS project subpath · ' +
        routes +
        ' routes after reload, lazy charts, CSS, JS, images, ' +
        downloads +
        ' downloads, ' +
        references +
        ' AI references',
    )
  } finally {
    page.off('response', verify)
  }
}

async function checkCompanions(page, base, requests) {
  const media = () => requests.filter((s) => /\.(mp4|webm)$/.test(s))
  await page.locator('.pet-film-link').click()
  assert.equal(page.url(), base + '#/welcome/companions')
  await page.locator('#reel-title').waitFor()
  await page.reload()
  await page.waitForFunction(() => document.activeElement?.id === 'reel-title' && window.scrollY > 0)
  const video = page.locator('.reel-stage video')
  const list = page.locator('.reel-index button:not(.reel-restart)')
  const editions = page.locator('.reel-caption button')
  const checkTime = async (chapter, edition, paused = false) => {
    await page.waitForFunction(
      ({ chapter, edition, paused }) => {
        const m = document.querySelector('.reel-stage video')
        const buttons = [...document.querySelectorAll('.reel-index button')]
        return (
          m.currentSrc.includes('/' + edition + '-v1.') &&
          m.readyState >= 2 &&
          !m.seeking &&
          m.paused === paused &&
          m.duration === 88 &&
          Math.floor(m.currentTime / 8) === chapter &&
          buttons[chapter].getAttribute('aria-current') === 'true'
        )
      },
      { chapter, edition, paused },
      { timeout: 15000 },
    )
  }
  assert.equal(await list.count(), 11)
  await editions.nth(1).click()
  await editions.first().click()
  assert.equal(await video.getAttribute('src'), null)
  assert.deepEqual(media(), [])
  await list.nth(4).click()
  await checkTime(4, 'classic')
  assert.ok(await video.evaluate((m) => m.muted && m.loop && m.playsInline && m.videoWidth === 512))
  await editions.nth(1).click()
  await checkTime(4, 'chibi')
  await video.evaluate((m) => m.pause())
  const paused = await video.evaluate((m) => m.currentTime)
  await editions.first().click()
  await checkTime(4, 'classic', true)
  assert.ok(Math.abs((await video.evaluate((m) => m.currentTime)) - paused) < 0.25)
  await list.last().click()
  await checkTime(10, 'classic')
  await video.evaluate((m) => {
    m.currentTime = 87.75
  })
  await checkTime(0, 'classic')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForFunction(() => document.querySelector('.reel-stage video').paused)
  await page.locator('.reel-link').click()
  await page.waitForFunction(() => window.scrollY > 0)
  assert.equal(await video.evaluate((m) => m.paused), true)
  await page.locator('.reel-notes summary').click()
  assert.equal(await page.locator('.reel-notes a').count(), 3)
  assert.ok(
    media().length >= 2 &&
      media().every((s) => /^companion-reel\/(classic|chibi)-v1\.(mp4|webm)$/.test(s)),
  )
  console.log('PASS films · source links, deep link, lazy 11 chapters, style, pause, loop and credits')
}

// The switch recording is separate from the gallery and the live wardrobe.
// Jumping between chapters must not install a pack or change a real draft.
async function checkSwitchFilm(page, base, requests) {
  const root = page.locator('.switch-film')
  const media = root.locator('video')
  const tabs = root.locator('.switch-chapters button')
  const downloads = () => requests.filter((path) => /^role-switch\/.*\.(mp4|webm)$/.test(path))
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1440, height: 900 })
  try {
    await page.goto(base + '#/welcome/switch')
    await page.reload()
    await page.waitForFunction(() => document.activeElement?.id === 'switch-title' && scrollY > 0)
    assert.equal(await media.getAttribute('src'), null)
    assert.deepEqual(downloads(), [])
    assert.equal(await tabs.count(), 4)
    const draft = page.locator('.live-add input')
    await draft.fill('My own draft')
    const theme = await page.locator('.site-root').getAttribute('data-theme')
    await page.goto(base + '#/welcome')
    await page.locator('.switch-teaser').click()
    await page.waitForFunction(
      () => {
        const v = document.querySelector('.switch-film video')
        return (
          v.readyState >= 2 &&
          !v.paused &&
          v.currentTime > 0.1 &&
          v.videoWidth === 1920 &&
          v.videoHeight === 1200
        )
      },
      null,
      { timeout: 20000 },
    )
    assert.equal(page.url(), base + '#/welcome/switch')
    assert.equal(await media.evaluate((v) => v.muted && v.playsInline && !v.loop), true)
    await tabs.nth(2).click()
    await page.waitForFunction(() => {
      const v = document.querySelector('.switch-film video')
      return (
        v.currentTime >= 8 &&
        !v.paused &&
        !v.seeking &&
        document.querySelectorAll('.switch-chapters button')[2].hasAttribute('aria-current')
      )
    })
    await root.locator('.switch-bar button').first().click()
    assert(await media.evaluate((v) => v.paused))
    await root.locator('input[type=range]').press('End')
    await page.waitForFunction(() => document.querySelector('.switch-film video').currentTime > 20)
    await tabs.nth(3).click()
    await page.waitForFunction(() => {
      const v = document.querySelector('.switch-film video')
      return !v.paused && v.currentTime >= 15 && v.currentTime < 20 && !v.seeking
    })
    assert.equal(await draft.inputValue(), 'My own draft')
    assert.equal(await page.locator('.site-root').getAttribute('data-theme'), theme)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForFunction(() => document.querySelector('.switch-film video').paused)
    assert.equal(new Set(downloads()).size, 1)
    const previous = await media.elementHandle()
    await page.locator('header .lang').click()
    await page.waitForFunction((el) => !el.isConnected && el.paused && !el.hasAttribute('src'), previous)
    await previous.dispose()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForFunction(() => document.querySelector('.switch-film').dataset.format === 'mobile')
    assert.equal(await media.getAttribute('src'), null)
    await tabs.nth(2).click()
    await page.waitForFunction(
      () => {
        const v = document.querySelector('.switch-film video')
        return (
          !v.paused && v.videoWidth === 860 && v.videoHeight === 1864 && v.currentTime >= 8 && !v.seeking
        )
      },
      null,
      { timeout: 20000 },
    )
    assert.equal(new Set(downloads()).size, 2)
    assert(
      downloads().every((path) => /^role-switch\/(desktop|mobile)-(zh|en)-v1\.(mp4|webm)$/.test(path)),
    )
    assert.equal(await draft.inputValue(), 'My own draft')
    await page.goto(base + '#/components')
    await page.locator('.guide').waitFor()
    await page.locator('header .lang').click()
    console.log(
      'PASS switch film · lazy, real dimensions, playback, chapters, position, language, cleanup, draft and theme',
    )
  } finally {
    await page.setViewportSize(viewport)
  }
}
