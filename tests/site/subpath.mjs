import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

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
      const links = await page
        .locator('a[href], img[src], link[rel=stylesheet], script[src]')
        .evaluateAll((nodes) =>
          nodes.map((element) => element.href || element.src).filter((url) => url?.startsWith('http')),
        )
      for (const url of links) assert.ok(url.startsWith(base), name + ' unexpectedly includes ' + url)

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
