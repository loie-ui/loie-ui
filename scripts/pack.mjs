import { execFileSync } from 'node:child_process'
import { access, mkdir, mkdtemp, readFile, rename, rm } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const license = await readFile(join(root, 'LICENSE'), 'utf8')
const args = process.argv.slice(2)
if (args.length && (args[0] !== '--out-dir' || args.length !== 2 || !args[1]))
  throw new Error('Usage: npm run pack:local -- [--out-dir directory]')
const out = resolve(root, args[1] || 'artifacts')
await mkdir(out, { recursive: true })
const staging = await mkdtemp(join(out, '.pack-'))
try {
  const outputs = []
  for (const pkg of ['themes', 'ui', 'markdown', 'characters', 'wardrobe', 'charts']) {
    const cwd = join(root, 'packages', pkg)
    const config = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'))
    // npm workspaces ship independently, so each archive needs a full license.
    assert.equal(config.license, 'MIT', pkg + ' license metadata')
    assert.equal(await readFile(join(cwd, 'LICENSE'), 'utf8'), license, pkg + ' license text')
    const required = [
      'dist/index.js',
      'dist/index.d.ts',
      ...(['characters', 'wardrobe'].includes(pkg) ? ['dist/directory.js', 'dist/directory.d.ts'] : []),
      ...(pkg === 'characters'
        ? ['dist/collection.js', 'dist/collection.d.ts', 'dist/theme.js', 'dist/theme.d.ts']
        : ['dist/style.css', 'dist/style.css.d.ts', 'dist/layered.css', 'dist/layered.css.d.ts']),
      'README.md',
      'LICENSE',
      'NOTICE.md',
      ...(pkg === 'ui' ? ['ai/manifest.json'] : pkg === 'themes' ? ['dist/tokens.json'] : []),
    ]
    for (const path of required) {
      try {
        await access(join(cwd, path))
      } catch {
        throw Error(
          'Missing ' + pkg + '/' + path + '. Run npm run generate and npm run build:lib before packing.',
        )
      }
    }
    if (pkg === 'ui') {
      const manifest = JSON.parse(await readFile(join(cwd, 'ai/manifest.json'), 'utf8'))
      assert.equal(manifest.version, config.version)
      assert.equal(manifest.name, config.name)
      required.push('ai/llms.txt', 'ai/context.json', 'ai/recipes.json', 'ai/character-errors.json')
      for (const guide of manifest.guides) {
        for (const locale of ['zh-CN', 'en-US']) required.push('ai/' + locale + '/' + guide + '.md')
      }
      const { recipes } = JSON.parse(await readFile(join(cwd, 'ai/recipes.json'), 'utf8'))
      const exampleFiles = new Set(recipes.flatMap((recipe) => recipe.files))
      for (const file of exampleFiles) {
        assert.match(file, /^[a-z-]+\.(tsx?|css)$/)
        const path = 'ai/examples/' + file
        const original = (await readFile(join(root, 'site', file), 'utf8')).replaceAll(
          '../packages/markdown/src/style.css',
          '@loie-ui/markdown/style.css',
        )
        assert.equal(
          (await readFile(join(cwd, path), 'utf8')).trimEnd(),
          original.trimEnd(),
          'Outdated ' + path + '. Run npm run generate before packing.',
        )
        required.push(path)
      }
      for (const component of manifest.components) {
        for (const locale of ['zh-CN', 'en-US']) required.push('ai/' + component.docs[locale])
      }
    }
    const command = process.env.npm_execpath
    const args = [
      'pack',
      '--ignore-scripts',
      '--json',
      '--workspaces=false',
      '--pack-destination',
      staging,
    ]
    const info = execFileSync(command ? process.execPath : 'npm', command ? [command, ...args] : args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: 2 ** 22,
    })
    const [report] = JSON.parse(info)
    assert.equal(report.name, config.name)
    const included = new Set(report.files.map((file) => file.path))
    for (const path of included) {
      assert(
        !/(?:^|\/)loie-motion\/|\.(?:aurz?|mp4|webm)$/i.test(path),
        'Keep optional motion packs and source media out of the runtime package: ' + path,
      )
    }
    for (const path of required) assert(included.has(path), 'Missing package file ' + path)
    for (const path of included)
      assert(
        /^(?:package\.json$|README\.md$|LICENSE$|NOTICE\.md$|(?:dist|ai)\/)/.test(path),
        'Unexpected package file ' + path,
      )
    outputs.push(report)
  }
  for (const { filename, size, files } of outputs) {
    await rename(join(staging, filename), join(out, filename))
    console.log(
      relative(root, join(out, filename)) + ' · ' + files.length + ' files · ' + size + ' bytes',
    )
  }
} finally {
  await rm(staging, { recursive: true, force: true })
}
