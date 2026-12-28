// The static template catalogue is built from the same routes, packages and
// downloadable files as the UI. It contains no local paths or user content.
import assert from 'node:assert/strict'
import { readFile, writeFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { templateHref, templateIds, templates } from '../site/template-index'

const out = 'site/public/templates'
const records = []
for (const id of templateIds) {
  const meta = templates[id]
  for (const file of meta.files) {
    assert.match(file, /^(?:personal\/)?[a-zA-Z-]+\.(tsx?|css)$/)
    assert.ok((await stat(join(out, file))).isFile(), file)
  }
  const code = await readFile(join(out, meta.files[0]), 'utf8')
  const packages = new Set(['@loie-ui/react', '@loie-ui/themes'])
  for (const item of code.matchAll(/from ['"](@loie-ui\/[a-z-]+)['"]/g)) packages.add(item[1])
  for (const locale of ['zh-CN', 'en-US'])
    for (const mode of ['light', 'dark']) {
      assert.ok(
        (await stat('site/public/template-previews/' + id + '-' + locale + '-' + mode + '.webp')).size >
          0,
      )
    }
  records.push({
    id,
    route: templateHref(id),
    ...meta,
    packages: [...packages],
    assets: code.includes('themeArtwork') || code.includes('./art/') ? ['../art/'] : [],
  })
}
await writeFile(
  join(out, 'manifest.json'),
  JSON.stringify(
    {
      schemaVersion: 1,
      locales: ['zh-CN', 'en-US'],
      sourceBase: './',
      entries: records,
    },
    null,
    2,
  ) + '\n',
)
console.log('Verified ' + records.length + ' templates with bilingual previews and source downloads')
