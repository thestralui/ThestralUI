import ts from 'typescript-ast'
import type { Project, Source } from './project'

export function renderSources(project: Project) {
  return project.files.filter(
    ({ path, pkg }) =>
      /^packages\/(?:ui|core|thestralui|content\/(?:fonts\/)?[^/]+|platforms\/[^/]+|integrations\/[^/]+\/[^/]+)\/src\//.test(
        path
      ) &&
      !pkg.manifest.private &&
      !/(?:^|\/)(?:tests?|__tests__|fixtures?|__fixtures__|test-utils|demos?)(?:\/|$)|\.(?:test(?:-d)?|spec|stories)\./.test(
        path
      )
  )
}

interface Origin {
  name: string
  module?: string
  decl?: ts.Declaration
}

// Keep the originating import name through local aliases, destructuring and re-export barrels.
export function originOf(
  checker: ts.TypeChecker,
  node: ts.Node,
  seen = new Set<ts.Symbol>()
): Origin | undefined {
  if (
    ts.isAsExpression(node) ||
    ts.isParenthesizedExpression(node) ||
    ts.isSatisfiesExpression(node)
  )
    return originOf(checker, node.expression, seen)
  if (ts.isStringLiteralLike(node)) return { name: node.text, module: '(host)' }
  if (ts.isPropertyAccessExpression(node)) {
    const base = originOf(checker, node.expression, new Set(seen))
    if (base?.module && (base.name === '*' || base.name === 'default')) {
      return { module: base.module, name: node.name.text }
    }
    node = node.name
  }
  if (!ts.isIdentifier(node) && !ts.isStringLiteral(node)) return
  let symbol = checker.getSymbolAtLocation(node)
  while (symbol && !seen.has(symbol)) {
    seen.add(symbol)
    const decl = symbol.valueDeclaration ?? symbol.declarations?.[0]
    if (!decl) return
    const from = ts.findAncestor(
      decl,
      (n) => ts.isImportDeclaration(n) || ts.isExportDeclaration(n)
    )
    if (
      from?.moduleSpecifier &&
      ts.isStringLiteralLike(from.moduleSpecifier) &&
      /^(?:react(?:-native(?:-web)?|\/jsx(?:-dev)?-runtime)?|@thestralui\/(?:core|web)|thestralui)$/.test(
        from.moduleSpecifier.text
      )
    ) {
      const name =
        ts.isImportSpecifier(decl) || ts.isExportSpecifier(decl)
          ? (decl.propertyName ?? decl.name).text
          : ts.isNamespaceImport(decl)
            ? '*'
            : 'default'
      return { module: from.moduleSpecifier.text, name }
    }
    if (symbol.flags & ts.SymbolFlags.Alias) {
      symbol = checker.getImmediateAliasedSymbol(symbol)
      continue
    }
    if (ts.isVariableDeclaration(decl) && decl.initializer) {
      const bound = originOf(checker, decl.initializer, seen)
      if (bound) return bound
    }
    if (
      ts.isBindingElement(decl) &&
      ts.isVariableDeclaration(decl.parent.parent) &&
      decl.parent.parent.initializer
    ) {
      const bound = originOf(checker, decl.parent.parent.initializer, seen)
      if (bound?.module)
        return { module: bound.module, name: (decl.propertyName ?? decl.name).getText() }
    }
    return { name: symbol.name, decl }
  }
}

export function isWebSource(file: Source) {
  return !/\.(?:native|ios|android)\.[^.]+$/.test(file.path)
}
