/** Test the packed files outside this workspace, with no TS path aliases. */
import { execFileSync } from 'node:child_process'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { build, transform } from 'esbuild'

const root = fileURLToPath(new URL('../', import.meta.url))
const readJSON = async (file) => JSON.parse(await readFile(file, 'utf8'))
const lock = (await readJSON(join(root, 'package-lock.json'))).packages
const versionOf = (name) => lock['node_modules/' + name].version
const legacy = process.env.AURELIA_REACT_MAJOR === '18'
const dependencies = {
  react: legacy ? '18.2.0' : versionOf('react'),
  'react-dom': legacy ? '18.2.0' : versionOf('react-dom'),
  '@types/react': legacy ? '18' : versionOf('@types/react'),
  '@types/react-dom': legacy ? '18' : versionOf('@types/react-dom'),
  typescript: versionOf('typescript'),
}
const cwd = await mkdtemp(join(tmpdir(), 'aurelia-consumer-'))
const run = (args) => execFileSync(process.execPath, args, { cwd, stdio: 'inherit', timeout: 120000 })
const write = (file, source) => writeFile(join(cwd, file), source)
try {
  const expectedVersions = new Map()
  for (const directory of ['themes', 'ui']) {
    const pkg = await readJSON(join(root, 'packages', directory, 'package.json'))
    expectedVersions.set(pkg.name, pkg.version)
    const tarball = pkg.name.slice(1).replace('/', '-') + '-' + pkg.version + '.tgz'
    await copyFile(join(root, 'artifacts', tarball), join(cwd, tarball))
    dependencies[pkg.name] = 'file:./' + tarball
  }
  await write(
    'package.json',
    JSON.stringify({ name: 'aurelia-consumer-check', private: true, type: 'module', dependencies }),
  )
  const install = [
    'install',
    '--ignore-scripts',
    '--prefer-offline',
    '--no-audit',
    '--no-fund',
    '--fetch-retries=1',
    '--fetch-timeout=20000',
    '--fetch-retry-mintimeout=1500',
  ]
  if (process.env.npm_execpath) run([process.env.npm_execpath, ...install])
  else
    execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', install, {
      cwd,
      stdio: 'inherit',
      shell: process.platform === 'win32',
      timeout: 120000,
    })

  const manifest = await readJSON(join(cwd, 'node_modules/@loie-ui/react/ai/manifest.json'))
  const generated = await readJSON(join(root, 'packages/ui/ai/manifest.json'))
  const ui = await readJSON(join(cwd, 'node_modules/@loie-ui/react/package.json'))
  const theme = await readJSON(join(cwd, 'node_modules/@loie-ui/themes/package.json'))
  for (const pkg of [ui, theme]) assert.equal(pkg.version, expectedVersions.get(pkg.name))
  assert.equal(manifest.name, ui.name)
  assert.equal(manifest.version, ui.version)
  assert.equal(manifest.version, generated.version)
  assert.deepEqual(manifest.themes, generated.themes)
  assert.deepEqual(manifest.iconNames, generated.iconNames)
  assert.deepEqual(ui.dependencies, { [theme.name]: theme.version })
  assert.deepEqual(theme.dependencies ?? {}, {})
  assert.deepEqual(Object.keys(ui.peerDependencies).sort(), ['react', 'react-dom'])
  assert(manifest.componentCount >= 123)
  const themeNames = new Set(manifest.themes)
  assert.equal(themeNames.size, manifest.themes.length)
  for (const name of ['clover', 'lyre', 'amber', 'cloudbell', 'sakura', 'verdant', 'thunder', 'tide'])
    assert(themeNames.has(name), 'Missing original theme ' + name)
  assert(manifest.iconNames.length >= 100)
  assert.equal(new Set(manifest.iconNames).size, manifest.iconNames.length)
  const context = await readJSON(join(cwd, 'node_modules/@loie-ui/react/ai/context.json'))
  assert.deepEqual(
    context.components,
    manifest.components.map((c) => c.name),
  )
  assert.deepEqual(context.iconNames, manifest.iconNames)
  assert.deepEqual(context.themes, manifest.themes)
  assert.deepEqual(context.hooks, manifest.hooks)
  assert(manifest.hooks.includes('useChatStream'))
  assert(manifest.streamHelpers.includes('readChatStream'))
  assert.deepEqual(context.streamHelpers, manifest.streamHelpers)
  assert.deepEqual(context.references.readChatStream, context.references.useChatStream)
  assert(manifest.hooks.includes('useNotification'))
  for (const guide of [
    ...context.references.characters,
    ...context.references.useNotification,
    ...context.references.CharacterWardrobe,
  ]) {
    const file = await readFile(join(cwd, 'node_modules/@loie-ui/react/ai', guide), 'utf8')
    assert.match(file, /```tsx/)
  }
  const codes = await readJSON(
    join(cwd, 'node_modules/@loie-ui/react/ai', context.references.characterErrors),
  )
  assert.equal(codes.package, '@loie-ui/characters')
  assert(codes.errors.some((item) => item.code === 'MAGIC'))
  assert.deepEqual(context.guides, manifest.guides)
  for (const type of ['ChatStreamRequest', 'ChatStreamSnapshot', 'ChatStreamConnection'])
    assert.equal(manifest.types[type]?.exported, true, 'Missing public type ' + type)
  assert.equal(context.version, ui.version)
  assert.equal(new Set(manifest.components.map((item) => item.name)).size, manifest.componentCount)

  // Compiling the shipped examples in the consumer catches missing declaration
  // imports and snippets that worked only through monorepo path aliases.
  const imports = [...new Set(manifest.components.flatMap((component) => component.imports))].sort()
  const snippets = manifest.components
    .map((item) => '  <section data-component="' + item.name + '">' + item.code + '</section>')
    .join('\n')
  const app = `
    import { ThemeProvider, type Column, type IconName, type ThemeName as ReactThemeName, ${imports.join(', ')} } from '@loie-ui/react';
    import { themes, type ThemeName } from '@loie-ui/themes';
    type ManifestTheme = ${JSON.stringify(manifest.themes)}[number];
    type ManifestIcon = ${JSON.stringify(manifest.iconNames)}[number];
    type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
    type Expect<T extends true> = T;
    type PackageThemes = Expect<Equal<ThemeName, ManifestTheme>>;
    type ReactThemes = Expect<Equal<ReactThemeName, ManifestTheme>>;
    type ReactIcons = Expect<Equal<IconName, ManifestIcon>>;
    export const row: Column<{name:string}>={title:"Name", dataIndex:"name"};
    // @ts-expect-error A misspelled field is not a valid key.
    export const invalid: Column<{name:string}>={title:"Name", dataIndex:"typo"};
    export function App({theme,locale}:{theme:ThemeName;locale:string}) {
      return <ThemeProvider theme={theme} locale={locale} mode="dark">
        <main data-primary={themes[theme].dark.primary}>
          ${snippets}
        </main>
      </ThemeProvider>;
    }
  `
  await write('app.tsx', app)
  await write(
    'translated-options.ts',
    `
    import { useI18n } from '@loie-ui/react';
    const items = [{ label: ['海岸', 'Shore'] }, { label: ['雪山', 'Summit'] }] as const;
    export function useLabels() {
      const { t } = useI18n();
      // @ts-expect-error Both translations are required.
      t('missing');
      // @ts-expect-error The second translation must be a string.
      t('数量', 10);
      // @ts-expect-error An extra translation must not get silently discarded.
      t('数量', 'Count', 'third');
      const pair: readonly [string, string] = ['称呼', 'Name'];
      return [t(...pair), t('地点', 'Location'), ...items.map(item => t(...item.label))];
    }
  `,
  )
  await write('themes.ts', "import '@loie-ui/themes/style.css';")
  await write(
    'client.ts',
    `
    import '@loie-ui/react/style.css';
    import './themes.js';
    export {App} from './app.js';
  `,
  )
  const standalone = manifest.themes.map((name, i) => ({ name, entry: 'minimal-' + i }))
  for (const { name, entry } of standalone) {
    await write(
      entry + '.ts',
      `
        import ${JSON.stringify('@loie-ui/themes/' + name + '.css')};
        export { Button } from '@loie-ui/react';
      `,
    )
  }
  for (const [module, moduleResolution] of [
    ['NodeNext', 'NodeNext'],
    ['ESNext', 'Bundler'],
  ]) {
    run([
      './node_modules/typescript/bin/tsc',
      '--noEmit',
      '--strict',
      '--noUncheckedSideEffectImports',
      '--target',
      'es2022',
      '--module',
      module,
      '--moduleResolution',
      moduleResolution,
      '--jsx',
      'react-jsx',
      'client.ts',
      'translated-options.ts',
      ...standalone.map(({ entry }) => entry + '.ts'),
    ])
    console.log('TypeScript · ' + moduleResolution + ' passed')
  }

  // Transpile only the fixture. Node must load both packed libraries via exports.
  await write('app.mjs', (await transform(app, { loader: 'tsx', format: 'esm', jsx: 'automatic' })).code)
  await write(
    'server.mjs',
    `
    import { App } from './app.mjs';
    import { createElement, version } from 'react';
    import { renderToString } from 'react-dom/server';
    import { readFileSync } from 'node:fs';
    import assert from 'node:assert/strict';
    import { themes, themeNames, themeLabels } from '@loie-ui/themes';
    import { themeNames as reactThemes, iconNames, iconCatalog } from '@loie-ui/react';
    const load = name=>JSON.parse(readFileSync(new URL(import.meta.resolve(name)),'utf8'));
    assert.deepEqual(load('@loie-ui/themes/tokens.json'),themes);
    const manifest=load('@loie-ui/react/manifest.json');
    assert.equal(manifest.version,load('@loie-ui/react/package.json').version);
    assert.deepEqual(themeNames,manifest.themes);
    assert.deepEqual(reactThemes,manifest.themes);
    assert.deepEqual(new Set(Object.keys(themes)),new Set(themeNames));
    assert.deepEqual(themes,manifest.palette);
    assert.deepEqual(themeLabels,manifest.themeLabels);
    assert.deepEqual(iconNames,manifest.iconNames);
    assert.deepEqual(iconCatalog,manifest.iconCatalog);
    for (const theme of themeNames)
      for (const locale of ['zh-CN','en-US']) {
        const html=renderToString(createElement(App,{theme,locale}));
        assert(html.includes('lang="'+locale+'"') && html.includes('data-theme="'+theme+'"'));
        assert.equal(html.split('data-component="').length-1,manifest.componentCount);
      }
    console.log('SSR · Node',process.version,'React',version,'·',manifest.componentCount,'examples across',themeNames.length,'themes in two locales');
  `,
  )
  run(['server.mjs'])

  const bundle = async (entryPoints, external = []) =>
    build({
      absWorkingDir: cwd,
      entryPoints,
      external,
      bundle: true,
      write: false,
      format: 'esm',
      platform: 'browser',
      jsx: 'automatic',
      outdir: 'out',
      loader: { '.webp': 'file' },
      metafile: true,
      minify: true,
      define: { 'process.env.NODE_ENV': '"production"' },
    })
  const styleOf = (built, entry) => {
    const style = built.outputFiles.find((file) => basename(file.path) === entry + '.css')
    assert(style, 'No CSS output for ' + entry)
    return style.text
  }
  const selectors = (css) =>
    new Set([...css.matchAll(/\[data-theme=["']?([^"'\]]+)["']?\]/g)].map((match) => match[1]))
  // Check the theme package separately, since UI styles also reference some themes.
  const full = await bundle(['client.ts', 'themes.ts'])
  const css = styleOf(full, 'client')
  assert(css?.includes('.au-button') && css.includes('cloudbell'), 'Missing component or theme styles')
  assert.deepEqual(selectors(styleOf(full, 'themes')), themeNames)
  const minimal = await bundle(
    standalone.map(({ entry }) => entry + '.ts'),
    ['react', 'react-dom'],
  )
  let buttonBytes = 0
  for (const { name, entry } of standalone) {
    assert.deepEqual(selectors(styleOf(minimal, entry)), new Set([name]), 'Theme CSS isolation: ' + name)
    const output = Object.values(minimal.metafile.outputs).find(
      (item) => item.entryPoint === entry + '.ts',
    )
    assert(output, 'No ESM output for ' + entry)
    for (const [file, info] of Object.entries(output.inputs)) {
      if (/\/dist\/(table\/|special\/|data\.js|forms\.js|feedback\.js|navigation\.js)/.test(file))
        assert.equal(info.bytesInOutput, 0, 'Button-only import retained ' + file)
    }
    buttonBytes = Math.max(buttonBytes, output.bytes)
  }
  console.log(
    standalone.length,
    'isolated theme bundles passed · max Button-only ESM excluding React:',
    buttonBytes,
    'bytes',
  )
} finally {
  await rm(cwd, { recursive: true, force: true })
}
