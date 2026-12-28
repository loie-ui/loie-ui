import { resolve } from 'node:path'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { typeText } from '../../scripts/type-text'

const flags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope
const project = resolve('packages/ui/src')

// Compiles one virtual module inside the project, so that react resolves.
function read(imports: string[], fields: Record<string, string>) {
  const name = resolve(project, 'virtual.ts')
  const source =
    imports.join('\n') +
    '\ninterface Key { id: string }\nexport interface Sample {\n' +
    Object.entries(fields)
      .map(([key, type]) => key + ': ' + type)
      .join('\n') +
    '\n}\n'
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    types: [],
  }
  const host = ts.createCompilerHost(options)
  const { fileExists, readFile, getSourceFile } = host
  host.fileExists = (path) => path === name || fileExists(path)
  host.readFile = (path) => (path === name ? source : readFile(path))
  host.getSourceFile = (path, ...rest) =>
    path === name
      ? ts.createSourceFile(path, source, ts.ScriptTarget.ES2022, true)
      : getSourceFile(path, ...rest)
  const program = ts.createProgram([name], options, host)
  expect(
    ts.getPreEmitDiagnostics(program).map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')),
  ).toEqual([])
  const checker = program.getTypeChecker()
  const file = program.getSourceFile(name)!
  const sample = file.statements.find(
    (node) => ts.isInterfaceDeclaration(node) && node.name.text === 'Sample',
  )!
  return Object.fromEntries(
    checker
      .getPropertiesOfType(checker.getTypeAtLocation(sample))
      .map((field) => [field.name, typeText(checker, checker.getTypeOfSymbol(field), file, flags)]),
  )
}

it('writes React types the same way whatever was imported first', () => {
  const fields = {
    node: 'ReactNode',
    style: 'CSSProperties',
    click: '(event: ReactMouse<HTMLDivElement>) => void',
    ref: 'Ref<HTMLElement> | undefined',
  }
  const names = "import type { ReactNode, CSSProperties, Ref, MouseEvent as ReactMouse } from 'react'"
  const portal = "import { createPortal } from 'react-dom'\nexport { createPortal }"
  const expected = {
    node: 'React.ReactNode',
    style: 'React.CSSProperties',
    click: '(event: React.MouseEvent<HTMLDivElement>) => void',
    ref: 'React.Ref<HTMLElement> | undefined',
  }
  expect(read([names, portal], fields)).toEqual(expected)
  expect(read([portal, names], fields)).toEqual(expected)
  expect(read(["import * as React from 'react'"], { node: 'React.ReactNode' })).toEqual({
    node: 'React.ReactNode',
  })
})

it('touches neither text, property names nor types that only share a name', () => {
  expect(
    read(["import type { Key as ReactKey } from 'react'"], {
      literal: '"Select Key" | "ReactNode"',
      shape: '{ Key: string; Ref?: ReactKey }',
      native: '(event: MouseEvent) => void',
      own: 'Key[]',
    }),
  ).toEqual({
    literal: '"Select Key" | "ReactNode"',
    shape: '{ Key: string; Ref?: React.Key; }',
    native: '(event: MouseEvent) => void',
    own: 'Key[]',
  })
})
