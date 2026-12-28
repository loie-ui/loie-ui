import { build } from 'esbuild'
import ts from 'typescript'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve, sep, normalize } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const destinations = Object.fromEntries(
  ['themes', 'ui', 'characters', 'wardrobe'].map((name) => [name, join(root, 'packages', name, 'dist')]),
)
const stage = await mkdtemp(join(root, '.build-'))

// Source uses extensionless TS imports. Node ESM and NodeNext declaration consumers
// need explicit .js extensions, even on export-star and import() type references.
function esmImports(file, source, name) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  const edits = []
  function visit(node) {
    let specifier
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) specifier = node.moduleSpecifier
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
      specifier = node.argument.literal
    else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
      specifier = node.arguments[0]
    if (specifier && ts.isStringLiteral(specifier)) {
      const spec = specifier.text
      if (spec.startsWith('.')) {
        const base = resolve(dirname(file), spec)
        if (!/\.(?:js|mjs|css|json)$/.test(spec)) {
          const suffix = existsSync(base + '.js')
            ? '.js'
            : existsSync(join(base, 'index.js'))
              ? '/index.js'
              : null
          if (!suffix) throw new Error('Unresolved relative module ' + spec + ' in ' + file)
          edits.push([specifier.end - 1, suffix])
        }
      } else if (
        !/^(?:react(?:-dom)?(?:\/.*)?|@loie-ui\/themes)$/.test(spec) &&
        !(
          name === 'wardrobe' &&
          (/^@loie-ui\/(?:react|characters(?:\/(?:collection|theme))?)$/.test(spec) ||
            (file.startsWith(join(stage, name, 'directory.')) &&
              spec === '@loie-ui/characters/directory'))
        )
      ) {
        throw new Error('Unexpected dependency ' + spec + ' in ' + file)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(ast)
  for (const [at, suffix] of edits.reverse()) source = source.slice(0, at) + suffix + source.slice(at)
  return source
}

async function compile(name) {
  const dir = join(root, 'packages', name, 'src')
  const out = join(stage, name)
  await mkdir(out, { recursive: true })
  const entries =
    name === 'characters'
      ? ['index.ts', 'collection.ts', 'directory.ts', 'theme.ts']
      : name === 'wardrobe'
        ? ['index.ts', 'directory.tsx']
        : ['index.ts']
  const program = ts.createProgram(
    entries.map((file) => join(dir, file)),
    {
      rootDir: dir,
      outDir: out,
      declaration: true,
      emitDeclarationOnly: true,
      strict: true,
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: ts.JsxEmit.ReactJSX,
      skipLibCheck: true,
      esModuleInterop: true,
      types: ['react', 'react-dom'],
      paths: {
        '@loie-ui/themes': [join(stage, 'themes', 'index.d.ts')],
        ...(name === 'wardrobe' && {
          '@loie-ui/react': [join(stage, 'ui', 'index.d.ts')],
          '@loie-ui/characters': [join(stage, 'characters', 'index.d.ts')],
          '@loie-ui/characters/*': [join(stage, 'characters', '*.d.ts')],
        }),
      },
    },
  )
  const diagnostics = ts.getPreEmitDiagnostics(program)
  const files = program
    .getSourceFiles()
    .filter((file) => !file.isDeclarationFile)
    .map((file) => normalize(file.fileName))
  if (
    files.some(
      (file) => !file.startsWith(dir + sep) || /(?:-demos|examples|\.test|\.spec)\.tsx?$/.test(file),
    )
  ) {
    throw new Error('Library exports may only reach production source modules')
  }
  if (!diagnostics.length) diagnostics.push(...program.emit().diagnostics)
  if (diagnostics.length)
    throw new Error(
      ts.formatDiagnosticsWithColorAndContext(diagnostics, {
        getCanonicalFileName: (f) => f,
        getCurrentDirectory: () => root,
        getNewLine: () => '\n',
      }),
    )
  // Preserve each module boundary. Package consumers can drop entire components.
  await build({
    entryPoints: files,
    outbase: dir,
    outdir: out,
    bundle: false,
    platform: 'neutral',
    format: 'esm',
    target: 'es2022',
    jsx: 'automatic',
    legalComments: 'inline',
    charset: 'utf8',
  })
  for (const file of files) {
    const stem = join(out, relative(dir, file).replace(/\.tsx?$/, ''))
    for (const ext of ['.js', '.d.ts']) {
      const target = stem + ext
      const input = await readFile(target, 'utf8')
      const client =
        (name === 'ui' || name === 'wardrobe') && file === join(dir, 'index.ts') && ext === '.js'
          ? '"use client";\n'
          : ''
      await writeFile(target, client + esmImports(target, input, name))
    }
  }

  if (name === 'characters') {
    console.log('characters: ' + files.length + ' data and storage modules, no styles')
    return
  }
  const cssFiles =
    name === 'themes'
      ? [
          'style',
          'clover',
          'lyre',
          'amber',
          'cloudbell',
          'sakura',
          'verdant',
          'thunder',
          'tide',
          'neutral',
          'extensions',
        ]
      : name === 'wardrobe'
        ? ['style']
        : [
            'base',
            'navigation',
            'feedback',
            'data',
            'table/style',
            'special/style',
            'motion',
            'controls',
            'picker',
            'choices',
            'workflow',
            'cursor',
            'enterprise',
            'companion/art',
            'companion/companion',
          ]
  const cssSources = await Promise.all(cssFiles.map((f) => readFile(join(dir, f + '.css'), 'utf8')))
  async function writeStyle(file, text) {
    await writeFile(join(out, file + '.css'), text)
    await writeFile(join(out, file + '.css.d.ts'), 'export {};\n')
  }
  if (name === 'themes') {
    const { themes, themePacks } = await import(pathToFileURL(join(out, 'index.js')).href)
    for (const id of Object.keys(themePacks)) {
      if (id === 'layered') throw new Error('Theme id "layered" is reserved for the CSS entry')
      await writeStyle(id, await readFile(join(dir, 'generated', id + '.css'), 'utf8'))
    }
    await writeFile(join(out, 'tokens.json'), JSON.stringify(themes, null, 2) + '\n')
    for (const [i, css] of cssSources.entries()) await writeStyle(cssFiles[i], css)
  } else {
    await writeStyle('style', cssSources.join('\n'))
  }
  // Keep nested theme imports in the same layer. Only the host sets layer order.
  await writeStyle('layered', "@import './style.css' layer(loie);\n")
  console.log(
    name +
      ': ' +
      files.length +
      ' ESM modules with declarations, ' +
      cssFiles.length +
      ' stylesheet sources',
  )
}

try {
  await compile('themes')
  await compile('ui')
  await compile('characters')
  await compile('wardrobe')
  for (const [name, destination] of Object.entries(destinations)) {
    await rm(destination, { recursive: true, force: true })
    await rename(join(stage, name), destination)
  }
} finally {
  await rm(stage, { recursive: true, force: true })
}
