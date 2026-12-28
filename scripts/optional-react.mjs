import { build } from 'esbuild'
import ts from 'typescript'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdtemp, rename, rm, copyFile, writeFile } from 'node:fs/promises'

const root = fileURLToPath(new URL('../', import.meta.url))
// Keep optional engines out of both the base library and each other's release.
export async function buildOptionalReactPackage(name) {
  const dir = join(root, 'packages', name)
  const src = join(dir, 'src')
  const out = await mkdtemp(join(dir, '.build-'))
  try {
    const program = ts.createProgram([join(src, 'index.ts')], {
      rootDir: src,
      outDir: out,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      declaration: true,
      emitDeclarationOnly: true,
      skipLibCheck: true,
      strict: true,
      esModuleInterop: true,
      types: ['react', 'react-dom'],
    })
    const diagnostics = [...ts.getPreEmitDiagnostics(program), ...program.emit().diagnostics]
    if (diagnostics.length)
      throw new Error(
        ts.formatDiagnosticsWithColorAndContext(diagnostics, {
          getCanonicalFileName: (s) => s,
          getCurrentDirectory: () => root,
          getNewLine: () => '\n',
        }),
      )
    const result = await build({
      entryPoints: [join(src, 'index.ts')],
      outfile: join(out, 'index.js'),
      bundle: true,
      packages: 'external',
      tsconfigRaw: { compilerOptions: { jsx: 'react-jsx' } },
      format: 'esm',
      platform: 'neutral',
      target: 'es2022',
      charset: 'utf8',
      jsx: 'automatic',
      metafile: true,
    })
    for (const path of Object.keys(result.metafile.inputs))
      if (
        path.includes('node_modules/') ||
        path.includes('packages/ui/') ||
        path.includes('packages/themes/')
      )
        throw Error('Unexpected bundled dependency ' + path)
    await copyFile(join(src, 'style.css'), join(out, 'style.css'))
    await writeFile(join(out, 'style.css.d.ts'), 'export {};\n')
    await writeFile(join(out, 'layered.css'), "@import './style.css' layer(loie);\n")
    await writeFile(join(out, 'layered.css.d.ts'), 'export {};\n')
    await rm(join(dir, 'dist'), { force: true, recursive: true })
    await rename(out, join(dir, 'dist'))
    console.log(name + ' ESM + declarations, runtime dependencies external')
  } finally {
    await rm(out, { force: true, recursive: true })
  }
}
