import ts from 'typescript'

const react = /\/@types\/react\/index\.d\.ts$/

/**
 * Prints a type the same way every time. The compiler writes ReactNode or
 * React.ReactNode depending on which module it met first, so one new import
 * could rewrite every generated document.
 *
 * Works on the type's own nodes and the declaration behind each name. Text in
 * a literal, a property called Key and the browser's MouseEvent stay as they are.
 */
export function typeText(
  checker: ts.TypeChecker,
  type: ts.Type,
  file: ts.SourceFile,
  flags = ts.TypeFormatFlags.None,
) {
  // Both enums share the bits that matter here, as in checker.typeToString().
  const format = (flags as number) | ts.NodeBuilderFlags.IgnoreErrors
  const root = checker.typeToTypeNode(type, file, format)
  if (!root) return checker.typeToString(type, file, flags)
  const { factory } = ts
  const inReact = (name: string, typeArguments?: readonly ts.TypeNode[]) =>
    factory.createTypeReferenceNode(
      factory.createQualifiedName(factory.createIdentifier('React'), name),
      [...(typeArguments ?? [])],
    )
  // The checker leaves the symbol on the names it writes. Take the name from the
  // declaration, because an import may have renamed it.
  const reactName = (name: ts.Identifier & { symbol?: ts.Symbol }) => {
    let { symbol } = name
    if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
    // Helpers outside the React namespace, such as Booleanish, cannot be reached from it.
    const exported = symbol?.declarations?.some(
      ({ parent }) =>
        ts.isModuleBlock(parent) &&
        parent.parent.name.text === 'React' &&
        react.test(parent.getSourceFile().fileName),
    )
    return exported ? symbol?.name : undefined
  }
  const { transformed } = ts.transform(root, [
    (context) => (top) => {
      const visit = (node: ts.Node): ts.Node => {
        const next = ts.visitEachChild(node, visit, context)
        const name = ts.isTypeReferenceNode(next)
          ? next.typeName
          : ts.isImportTypeNode(next)
            ? next.qualifier
            : undefined
        if (!name || !ts.isIdentifier(name)) return next
        const { typeArguments } = next as ts.TypeReferenceNode | ts.ImportTypeNode
        const known = reactName(name)
        return known
          ? inReact(known, typeArguments)
          : ts.isImportTypeNode(next)
            ? factory.createTypeReferenceNode(name, typeArguments)
            : next
      }
      return ts.visitNode(top, visit) as ts.TypeNode
    },
  ])
  return ts
    .createPrinter({ removeComments: true })
    .printNode(ts.EmitHint.Unspecified, transformed[0], file)
}
