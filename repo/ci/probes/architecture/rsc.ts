import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript-ast'
import { isWebSource, originOf, renderSources } from './bindings'
import { exportTarget, type Finding, type Project, type Source } from './project'

const serverHooks = new Set(['useId', 'useMemo', 'useCallback', 'useDebugValue'])
const browsers = new Set([
  'window',
  'document',
  'navigator',
  'localStorage',
  'sessionStorage',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'ResizeObserver',
  'IntersectionObserver',
])

function hasDirective(ast: ts.SourceFile) {
  for (const node of ast.statements) {
    if (!ts.isExpressionStatement(node) || !ts.isStringLiteral(node.expression)) break
    if (node.expression.text === 'use client') return true
  }
  return false
}

function clientApi(ast: ts.SourceFile, checker: ts.TypeChecker): string | undefined {
  function visit(n: ts.Node): string | undefined {
    if (
      ts.isTypeNode(n) ||
      ts.isImportDeclaration(n) ||
      ts.isExportDeclaration(n) ||
      ts.isTypeAliasDeclaration(n) ||
      ts.isInterfaceDeclaration(n)
    )
      return
    if (ts.isJsxAttribute(n) && /^on[A-Z]/.test(n.name.getText())) return n.name.getText()
    if (ts.isCallExpression(n)) {
      const origin = originOf(checker, n.expression)
      const called =
        origin?.name ?? (ts.isIdentifier(n.expression) ? n.expression.text : undefined)
      if (
        called &&
        (called === 'createContext' ||
          (/^use[A-Z]/.test(called) &&
            !(origin?.module === 'react' && serverHooks.has(called))))
      )
        return called
    }
    if (
      ts.isIdentifier(n) &&
      browsers.has(n.text) &&
      !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) &&
      !(ts.isPropertyAssignment(n.parent) && n.parent.name === n) &&
      !ts.isTypeOfExpression(n.parent) &&
      !checker.getSymbolAtLocation(n)
    )
      return n.text
    return ts.forEachChild(n, visit)
  }
  return visit(ast)
}

function propagate(
  seeds: Map<Source, string>,
  importedBy: Map<Source, Source[]>,
  boundaries?: Set<Source>
) {
  const reached = new Map(seeds)
  for (const [file, why] of reached) {
    if (boundaries?.has(file)) continue
    for (const user of importedBy.get(file) ?? []) {
      if (!reached.has(user)) reached.set(user, why)
    }
  }
  return reached
}

export function checkRsc(project: Project): Finding[] {
  const files = renderSources(project).filter(
    (f) => isWebSource(f) && f.pkg.name !== '@thestralui/cli'
  )
  const fileSet = new Set(files)
  const importedBy = new Map<Source, Source[]>()
  const direct = new Map<Source, string>()
  const external = new Map<Source, string>()
  const boundaries = new Set<Source>()
  const findings: Finding[] = []
  const emit = (file: Source, detail: string, reason = detail) =>
    findings.push({ id: 'S-17', path: file.path, detail, reason })
  for (const file of files) {
    if (hasDirective(file.ast)) boundaries.add(file)
    const api = clientApi(file.ast, project.checker)
    if (api) direct.set(file, `${api} in ${file.path}`)
    for (const edge of file.imports) {
      if (!edge.runtime) continue
      const target = project.resolve(file, edge.specifier, 'web', edge.mode)
      if (target && fileSet.has(target)) {
        const users = importedBy.get(target) ?? []
        users.push(file)
        importedBy.set(target, users)
      } else if (
        !target &&
        !edge.specifier.startsWith('.') &&
        !/^(?:react(?:\/(?:jsx(?:-dev)?-runtime|compiler-runtime))?|node:.*)$/.test(
          edge.specifier
        )
      ) {
        // An opaque third-party runtime can justify an explicit client boundary.
        external.set(file, edge.specifier)
      }
    }
  }

  const needs = propagate(new Map([...external, ...direct]), importedBy)
  const uncovered = propagate(direct, importedBy, boundaries)
  for (const file of boundaries) {
    if (!needs.has(file)) emit(file, 'unnecessary use client on a server-safe module')
    for (const edge of file.imports) {
      if (!edge.runtime || !ts.isExportDeclaration(edge.node.parent)) continue
      const target = project.resolve(file, edge.specifier, 'web')
      if (target && fileSet.has(target) && !needs.has(target))
        emit(file, `client boundary forwards static module ${edge.specifier}`)
    }
  }

  const packages = new Map(files.map((f) => [f.pkg, f]))
  for (const [pkg, importer] of packages) {
    const exports = pkg.manifest.exports
    const keys =
      exports &&
      typeof exports === 'object' &&
      Object.keys(exports).some((k) => k.startsWith('.'))
        ? Object.keys(exports).filter((k) => k.startsWith('.'))
        : ['.']
    for (const key of keys) {
      const target = key === '.' ? pkg.name : pkg.name + key.slice(1)
      const file = project.resolve(importer, target, 'web')
      if (!file || !fileSet.has(file)) continue
      const evidence = uncovered.get(file)
      const output = exportTarget(exports, key, 'web')
      let publishedBoundary = false
      if (
        output &&
        /\.(?:cjs|mjs|js)$/.test(output) &&
        !output.includes('*') &&
        (evidence || boundaries.has(file))
      ) {
        const path = join(project.root, pkg.dir, output)
        const js = ts.createSourceFile(
          path,
          readFileSync(path, 'utf8'),
          ts.ScriptTarget.ESNext
        )
        publishedBoundary = hasDirective(js)
        if (boundaries.has(file) && !publishedBoundary)
          emit(file, `published ${output} lost use client for ${target}`)
      }
      if (evidence && !boundaries.has(file) && !publishedBoundary) {
        emit(
          file,
          `missing client boundary for ${target} (${evidence})`,
          `The public ${target} entry reaches ${evidence}. Splitting client bindings from server-consumable helpers requires an RSC compatibility review.`
        )
      }
    }
  }
  return findings
}
