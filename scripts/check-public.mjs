// Read-only release checks for this source profile. Never publish here.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'

const root = JSON.parse(await readFile('package.json', 'utf8'))
const packages = ['ui', 'themes', 'characters', 'wardrobe', 'charts', 'markdown']
const allowed = packages.map((name) => '@loie-ui/' + (name === 'ui' ? 'react' : name))
const retiredScope = ['@aurelia', 'kit'].join('-') + '/'
const forbidden = /\.(?:aurz?|mp4|m4v|webm|mov|webp|png|jpe?g|gif|wav|mp3|zip|map)$/i
for (const name of packages) {
  const pkg = JSON.parse(await readFile('packages/' + name + '/package.json', 'utf8'))
  assert.equal(pkg.version, root.version)
  assert.ok(allowed.includes(pkg.name))
  const file = join('artifacts', pkg.name.slice(1).replace('/', '-') + '-' + pkg.version + '.tgz')
  const paths = execFileSync('tar', ['-tzf', file], { encoding: 'utf8' }).trim().split('\n')
  const manifest = JSON.parse(
    execFileSync('tar', ['-xOf', file, 'package/package.json'], { encoding: 'utf8' }),
  )
  assert.equal(manifest.name, pkg.name)
  assert.equal(manifest.private, undefined)
  assert.deepEqual(manifest.publishConfig, { access: 'public', tag: 'latest' })
  assert.equal(manifest.version, pkg.version)
  assert.equal(manifest.license, 'MIT')
  assert.deepEqual(manifest.repository, {
    type: 'git',
    url: 'git+https://github.com/loie-ui/loie-ui.git',
    directory: 'packages/' + name,
  })
  assert.equal(manifest.homepage, 'https://loie-ui.github.io/loie-ui/')
  assert.equal(manifest.bugs?.url, 'https://github.com/loie-ui/loie-ui/issues')
  for (const script of ['install', 'preinstall', 'postinstall'])
    assert.equal(manifest.scripts?.[script], undefined)
  for (const [id, version] of Object.entries({
    ...manifest.dependencies,
    ...manifest.peerDependencies,
  })) {
    if (id.startsWith('@loie-ui/')) {
      assert.ok(allowed.includes(id))
      assert.equal(version, root.version)
    }
  }
  for (const path of paths) {
    assert.match(path, /^package\/(?:dist\/|ai\/|LICENSE$|NOTICE\.md$|README\.md$|package\.json$)/)
    assert.ok(!forbidden.test(path), path)
  }
  const content = execFileSync('tar', ['-xOzf', file], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
  assert.ok(
    !content.includes(retiredScope) &&
      !/(?:\/(?:Users|home)\/[^/]+\/|data:image\/(?:png|jpeg|webp)|loie-home\/|loie-corner\/|loie-motion\/|companion-reel\/|role-switch\/|\.\/cast\/|Xiaobaici|小白瓷|\.env\.local)/i.test(
        content,
      ),
    pkg.name,
  )
  console.log('PASS', pkg.name, paths.length)
}
// Site artwork is distributed separately from component packages. Verify
// both the exact output of the static build and the approved source copy.
const brand = JSON.parse(await readFile('scripts/site-art.json', 'utf8'))
for (const [file, digest] of Object.entries(brand)) {
  assert.match(file, /^(?:loie\.svg|branding\/[a-z-]+\.svg|loie-(?:motion|home|corner)\/[a-z-]+\.webp)$/)
  for (const folder of ['site/public', 'dist']) {
    assert.equal(
      createHash('sha256')
        .update(await readFile(join(folder, file)))
        .digest('hex'),
      digest,
      file,
    )
  }
}
// The player uses only reviewed web cuts, posters and chapter strips. These
// never enter the npm tarballs or the first-party artwork licence inventory.
const cast = JSON.parse(await readFile('scripts/site-cast.json', 'utf8'))
const roster = JSON.parse(await readFile('site/cast/roster.json', 'utf8'))
const expectedCast = []
const common = [
  'idle',
  'hello',
  'saved',
  'invalid',
  'disabled',
  'typing',
  'peek',
  'lift',
  'tug',
  'password',
  'error',
  'warning',
  'success',
  'info',
  'loading',
  'empty',
  'copied',
  'upload',
  'download',
]
assert.equal(roster.length, 25)
for (const role of roster) {
  assert.match(role.id, /^[a-z][a-z-]+$/)
  const name = 'cast/' + role.id + '-'
  expectedCast.push(name + 'hero.webp', name + 'avatar.webp', name + 'classic.png', name + 'chibi.png')
  if (role.id === 'firefly-jk') expectedCast.push(name + 'mecha.png', name + 'mecha-chibi.png')
  if (role.animated)
    for (const variant of ['classic', 'chibi'])
      for (const key of common) expectedCast.push(name + variant + '-' + key + '.png')
}
for (const source of ['xiaobaici', 'visitor'])
  for (const variant of ['classic', 'chibi'])
    expectedCast.push('cast/' + source + '-sheet-' + variant + '.webp')
assert.equal(expectedCast.length, 524)
const reels = JSON.parse(await readFile('scripts/site-reel.json', 'utf8'))
const expectedReel = ['classic', 'chibi'].flatMap((edition) =>
  ['-v1.mp4', '-v1.webm', '-poster-v1.webp', '-chapters-v1.webp'].map(
    (suffix) => 'companion-reel/' + edition + suffix,
  ),
)
const switchFilms = JSON.parse(await readFile('scripts/site-switch.json', 'utf8'))
const expectedSwitch = ['desktop', 'mobile'].flatMap((layout) =>
  ['zh', 'en'].flatMap((lang) =>
    ['mp4', 'webm', 'webp'].map((ext) => 'role-switch/' + layout + '-' + lang + '-v1.' + ext),
  ),
)
for (const [directory, approved, expected] of [
  ['cast', cast, expectedCast],
  ['companion-reel', reels, expectedReel],
  ['role-switch', switchFilms, expectedSwitch],
]) {
  assert.deepEqual(Object.keys(approved).sort(), expected.sort())
  for (const folder of ['site/public', 'dist']) {
    const entries = await readdir(join(folder, directory), { withFileTypes: true })
    assert.equal(entries.length, expected.length)
    for (const entry of entries) {
      const name = directory + '/' + entry.name
      assert.ok(entry.isFile() && Object.hasOwn(approved, name), name)
      assert.equal(
        createHash('sha256')
          .update(await readFile(join(folder, name)))
          .digest('hex'),
        approved[name],
        name,
      )
    }
  }
}
for (const path of await readdir('dist', { recursive: true })) {
  const normalized = path.replaceAll('\\', '/')
  if (
    Object.hasOwn(cast, normalized) ||
    Object.hasOwn(brand, normalized) ||
    Object.hasOwn(reels, normalized) ||
    Object.hasOwn(switchFilms, normalized)
  )
    continue
  assert.doesNotMatch(
    normalized,
    /^(?:cast|companion-reel|role-switch|branding|loie-motion|loie-home|loie-corner)\//,
  )
  if (forbidden.test(path))
    assert.match(path, /^template-previews[\\/][a-z-]+-(?:zh-CN|en-US)-(?:light|dark)\.webp$/)
}
console.log('Verified six local tarballs and the static site.')

let linksChecked = 0
function checkLinks(files, read, scope) {
  const all = new Set(files)
  for (const doc of files.filter((file) => file.endsWith('.md') || file.endsWith('llms.txt'))) {
    const prose = read(doc).replace(/^[ \t]*```[\s\S]*?^[ \t]*```[ \t]*$/gm, '')
    for (const [, target] of prose.matchAll(/\[[^\]\n]*\]\(([^)\n]+)\)/g)) {
      if (/^(?:https?:|mailto:|#)/.test(target)) continue
      const file = posix.join(posix.dirname(doc), decodeURIComponent(target.split(/[?#]/)[0]))
      assert.ok(all.has(file), scope + ' missing link from ' + doc + ' to ' + target)
      linksChecked++
    }
  }
}
for (const name of packages) {
  const file = 'artifacts/loie-ui-' + (name === 'ui' ? 'react' : name) + '-' + root.version + '.tgz'
  const paths = execFileSync('tar', ['-tzf', file], { encoding: 'utf8' }).trim().split('\n')
  // Check the exact document paths shipped in the archive. Never resolve a
  // broken package link against a different workspace package.
  const docs = paths.map((p) => p.slice('package/'.length))
  checkLinks(docs, (p) => readFileSync(join('packages', name, p), 'utf8'), name)
}
const pages = (await readdir('dist', { recursive: true })).map((p) => p.replaceAll('\\', '/'))
checkLinks(pages, (p) => readFileSync(join('dist', p), 'utf8'), 'site')
console.log('PASS', linksChecked, 'relative documentation and llms.txt links')
