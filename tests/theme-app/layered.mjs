// After npm run build:lib. Exercise package exports and server markup, without a site build.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build, stop } from 'esbuild'
import ts from 'typescript'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Button, Card, ThemeProvider } from '@loie-ui/react'
import { Markdown } from '@loie-ui/markdown'
import { CharacterWardrobe } from '@loie-ui/wardrobe'
import { withOfflineSite } from '../site/offline-browser.mjs'

const here = fileURLToPath(import.meta.url)
const root = fileURLToPath(new URL('../../', import.meta.url))
const packages = ['react', 'themes', 'markdown', 'wardrobe']
const entries = (file) => packages.map((name) => '@loie-ui/' + name + '/' + file + '.css')
const plain = entries('style')
const layered = entries('layered')
for (const specifier of [...plain, ...layered]) {
  const css = await readFile(new URL(import.meta.resolve(specifier)), 'utf8')
  if (layered.includes(specifier)) assert.equal(css.trim(), "@import './style.css' layer(loie);")
  else assert.doesNotMatch(css, /@layer\b|layer\(loie\)/)
  for (const moduleResolution of [ts.ModuleResolutionKind.NodeNext, ts.ModuleResolutionKind.Bundler]) {
    const result = ts.resolveModuleName(specifier, here, { moduleResolution }, ts.sys).resolvedModule
    assert.ok(
      result?.resolvedFileName.endsWith(specifier.slice(specifier.lastIndexOf('/')) + '.d.ts'),
      specifier,
    )
  }
}
console.log('PASS ordinary and layered CSS exports and declarations in all four packages')

const markup = renderToStaticMarkup(
  h(
    ThemeProvider,
    { theme: 'tide', id: 'outer' },
    h(Button, { id: 'save', variant: 'primary' }, 'Save'),
    h(Button, { id: 'inline', style: { borderRadius: 17 } }, 'Inline'),
    h(Card, { title: 'Wave' }, 'Outer'),
    h(ThemeProvider, { theme: 'neutral', id: 'inner' }, h(Card, null, 'Inner')),
    h(ThemeProvider, { theme: 'glowpost', id: 'extension' }, h(Card, null, 'Extension')),
    h(Markdown, { content: '**Draft**' }),
    h(CharacterWardrobe, { namespace: 'layer-demo', open: true, onOpenChange() {}, onApply() {} }),
  ),
)
const order = '@layer reset, loie, app;'
const overrides = `
  @layer reset { #save { border-radius: 2px } }
  @layer app {
    button { border-radius: 37px }
    .au-card { border-top-left-radius: 31px }
    .au-md { line-height: 3 }
    .wardrobe-body { display: flex }
  }
`
const imports = (entries) => entries.map((spec) => '@import "' + spec + '";').join('\n')
async function bundle(contents) {
  const result = await build({
    stdin: { contents, resolveDir: root, loader: 'css' },
    loader: { '.webp': 'file' },
    outdir: 'in-memory',
    bundle: true,
    minify: true,
    write: false,
  })
  assert.deepEqual(result.warnings, [])
  return result.outputFiles.find((file) => file.path.endsWith('.css')).text
}

const temp = await mkdtemp(join(tmpdir(), 'ak-layered-'))
try {
  const ordinary = await bundle(imports(plain))
  const scoped = await bundle(imports(layered))
  const app = await bundle(order + imports(layered) + overrides)
  const selected = await bundle(
    order + imports([layered[0]]) + '@import "@loie-ui/themes/tide.css" layer(loie);',
  )
  // A browser also needs the relative imports to work when the server ships CSS unchanged.
  const links = layered
    .map((name) => '<link rel="stylesheet" href="' + import.meta.resolve(name) + '">')
    .join('')
  const file = join(temp, 'server.html')
  await writeFile(file, '<!doctype html><style>' + order + '</style>' + links + markup)
  await withOfflineSite(async (page) => {
    const read = () =>
      page.evaluate(() => {
        const css = (selector) => getComputedStyle(document.querySelector(selector))
        return {
          button: css('#save').borderTopLeftRadius,
          inline: css('#inline').borderTopLeftRadius,
          card: css('#outer > .au-card').borderTopLeftRadius,
          nested: css('#inner .au-card').borderTopLeftRadius,
          extension: css('#extension .au-card').borderTopLeftRadius,
          markdown: css('.au-md').lineHeight,
          wardrobe: css('.wardrobe-body').display,
        }
      })
    const render = async (css) => {
      await page.setContent('<!doctype html><style>' + css + '</style>' + markup)
      return read()
    }
    await page.goto(pathToFileURL(file).href)
    const unbundled = await read()
    await page.addStyleTag({ content: overrides })
    const changed = await read()
    const baseline = await render(ordinary)
    assert.equal(baseline.card, '16px')
    assert.notEqual(baseline.nested, baseline.card)
    assert.equal(baseline.extension, '6px')
    assert.equal(baseline.wardrobe, 'grid')
    assert.equal(baseline.inline, '17px')
    assert.deepEqual(unbundled, baseline)
    assert.deepEqual(await render(scoped), baseline)
    assert.ok(
      await page.evaluate(() =>
        [...document.styleSheets[0].cssRules].every((rule) => rule.name === 'loie'),
      ),
    )
    assert.deepEqual(await render(order + ordinary + overrides), baseline)
    assert.deepEqual(await render(app), changed)
    assert.equal(changed.button, '37px')
    assert.equal(changed.inline, '17px')
    assert.equal(changed.card, '31px')
    assert.notEqual(changed.markdown, baseline.markdown)
    assert.equal(changed.wardrobe, 'flex')
    const tideOnly = await render(selected)
    assert.equal(tideOnly.card, baseline.card)
    assert.notEqual(tideOnly.extension, baseline.extension)
    assert.equal((await render(selected + overrides)).card, changed.card)
    assert.equal((await render(scoped + ordinary + overrides)).button, baseline.button)
    assert.deepEqual(await render('@layer reset, app, loie;' + scoped + overrides), baseline)
    assert.equal((await render('button{border-radius:4px}' + scoped)).button, '4px')
    const important =
      '@layer reset { button { border-radius: 7px !important } }' +
      '@layer app { #save { border-radius: 9px !important } }'
    assert.equal((await render(order + scoped + important)).button, '7px')
    console.log(
      'PASS direct CSS, esbuild, nested scopes, app order, unlayered reset, inline and important',
    )
  })
} finally {
  await stop()
  await rm(temp, { recursive: true, force: true })
}
