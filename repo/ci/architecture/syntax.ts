import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import ts from 'typescript-ast'
import type { Source } from '../../../ci/probes/architecture/project'
import { legacy } from './policy'

export type Emit = (path: string, rule: string, detail: string) => void

const hosts = new Set([
  'window',
  'document',
  'navigator',
  'location',
  'history',
  'localStorage',
  'sessionStorage',
  'MutationObserver',
  'ResizeObserver',
  'IntersectionObserver',
  'PerformanceObserver',
  'getComputedStyle',
  'matchMedia',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'HTMLElement',
  'Element',
  'Node',
  'Document',
  'Window',
  'EventTarget',
  'customElements',
])

// Use the installed DOM library for browser values, including constructors and
// global functions. Timers, microtasks and logging are shared across hosts.
function browserValues() {
  const path = join(dirname(ts.getDefaultLibFilePath({})), 'lib.dom.d.ts')
  const dom = ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest
  )
  const names = new Set(['global'])
  for (const statement of dom.statements) {
    if (ts.isVariableStatement(statement)) {
      for (const decl of statement.declarationList.declarations)
        if (ts.isIdentifier(decl.name)) names.add(decl.name.text)
    } else if (
      (ts.isFunctionDeclaration(statement) || ts.isModuleDeclaration(statement)) &&
      statement.name
    )
      names.add(statement.name.text)
  }
  for (const name of [
    'console',
    'setTimeout',
    'clearTimeout',
    'setInterval',
    'clearInterval',
    'queueMicrotask',
  ])
    names.delete(name)
  return names
}
const browserGlobals = browserValues()

// The versioned runtime is the single cross-bundle realm slot. Resolve the
// actual const declaration, so a shadowed key cannot grant access to the host.
function runtimeSlot(node: ts.Identifier, path: string, checker?: ts.TypeChecker) {
  if (node.text !== 'globalThis' || path !== 'packages/ui/src/runtime/runtime.ts')
    return false
  let base: ts.Expression = node
  while (
    ts.isParenthesizedExpression(base.parent) ||
    ts.isAsExpression(base.parent) ||
    ts.isTypeAssertionExpression(base.parent)
  )
    base = base.parent
  if (!ts.isElementAccessExpression(base.parent) || base.parent.expression !== base)
    return false
  const key = base.parent.argumentExpression
  if (!ts.isIdentifier(key)) return false
  const declaration = checker?.getSymbolAtLocation(key)?.valueDeclaration
  if (
    !declaration ||
    !ts.isVariableDeclaration(declaration) ||
    !(declaration.parent.flags & ts.NodeFlags.Const)
  )
    return false
  const init = declaration.initializer
  return (
    init &&
    ts.isCallExpression(init) &&
    ts.isPropertyAccessExpression(init.expression) &&
    init.expression.getText() === 'Symbol.for' &&
    !checker
      ?.getSymbolAtLocation(init.expression.expression)
      ?.declarations?.some((decl) => decl.getSourceFile() === node.getSourceFile()) &&
    init.arguments.length === 1 &&
    ts.isStringLiteral(init.arguments[0]) &&
    init.arguments[0].text === 'thestralui.runtime'
  )
}

const effect =
  /^(?:addEventListener|addListener|listen|subscribe|observe|register|install|setInterval|setTimeout|requestAnimationFrame|queueMicrotask|push|set|add|on|defineProperty|assign)$/

function immediatelyInvoked(node: ts.Node) {
  let current = node
  while (ts.isParenthesizedExpression(current.parent)) current = current.parent
  return ts.isCallExpression(current.parent) && current.parent.expression === current
}

function isProperty(node: ts.Identifier, ui: boolean) {
  const parent = node.parent
  return (
    (ts.isQualifiedName(parent) && parent.right === node) ||
    (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
    (ts.isPropertyAssignment(parent) && parent.name === node) ||
    (ts.isPropertySignature(parent) && parent.name === node) ||
    (ui && ts.isJsxAttribute(parent) && parent.name === node) ||
    (ui && ts.isExportSpecifier(parent) && !!parent.parent.parent.moduleSpecifier) ||
    (ui && ts.isImportTypeNode(parent) && parent.qualifier === node) ||
    (ts.isBindingElement(parent) && parent.propertyName === node)
  )
}

function forwardsValue(node: ts.Expression): boolean {
  if (ts.isIdentifier(node)) return true
  if (
    ts.isPropertyAccessExpression(node) ||
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node)
  )
    return forwardsValue(node.expression)
  return false
}

export function inspectSyntax(
  checker: ts.TypeChecker | undefined,
  file: Source,
  ring: string,
  emit: Emit
) {
  const { ast, path } = file
  const core = ring === 'core'
  const ui = file.pkg.dir === 'packages/ui'
  // A model is a pure calculation. A platform suffix on the resolved target
  // would let it select UI implementation code through an unsuffixed import.
  if (
    ui &&
    ring === 'ui' &&
    /\.model\.(?:native|web|ios|android)\.[cm]?[jt]sx?$/.test(path)
  )
    emit(path, 'model-variant', 'Models must be platform-independent')
  if (
    ui &&
    ring === 'ui' &&
    /\.(?:native|web|ios|android)\.[cm]?[jt]sx?$/.test(path) &&
    ast.statements.every(
      (node) =>
        ts.isExportDeclaration(node) ||
        ts.isImportDeclaration(node) ||
        ts.isInterfaceDeclaration(node) ||
        ts.isTypeAliasDeclaration(node) ||
        (ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression)) ||
        (ts.isExportAssignment(node) && forwardsValue(node.expression)) ||
        (ts.isVariableStatement(node) &&
          node.declarationList.declarations.every(
            (decl) => decl.initializer && forwardsValue(decl.initializer)
          ))
    )
  )
    emit(path, 'ui-forwarder', 'Platform variant has no implementation')
  const portable = core || ring === 'contracts' || ring === 'ui'
  const checkEffects =
    !ast.isDeclarationFile &&
    ring !== 'fixture' &&
    !(
      ring === 'devtools' &&
      (file.pkg.name === '@thestralui/cli' ||
        /\/(?:bin|cli)(?:\/|\.)/.test(path.slice(file.pkg.dir.length)))
    ) &&
    !(ring === 'thestralui' && /\/src\/setup[/.]/.test(path))
  // A CommonJS executable may dispatch its own main only when run directly.
  // Evaluate its imports, assignments and every other call as usual.
  const bin = file.pkg.manifest.bin
  const executable =
    ring === 'devtools' &&
    !!bin &&
    (typeof bin === 'string' ? [bin] : Object.values(bin)).some(
      (entry) => typeof entry === 'string' && join(file.pkg.dir, entry) === path
    )
  const entry =
    executable &&
    ast.statements.some(
      (statement) =>
        ts.isFunctionDeclaration(statement) &&
        statement.name?.text === 'main' &&
        statement.body
    )
  for (const statement of ast.statements) {
    if (
      ring === 'contracts' &&
      !(
        ts.isInterfaceDeclaration(statement) ||
        ts.isTypeAliasDeclaration(statement) ||
        ts.isImportDeclaration(statement) ||
        (ts.isImportEqualsDeclaration(statement) && statement.isTypeOnly) ||
        (ts.isExportDeclaration(statement) &&
          (statement.isTypeOnly ||
            (statement.exportClause &&
              ts.isNamedExports(statement.exportClause) &&
              statement.exportClause.elements.length > 0 &&
              statement.exportClause.elements.every((e) => e.isTypeOnly))))
      )
    ) {
      emit(path, 'contracts-runtime', ts.SyntaxKind[statement.kind])
    }
    if (checkEffects && ts.isImportDeclaration(statement) && !statement.importClause) {
      emit(path, 'side-effect-import', statement.moduleSpecifier.getText())
    }
    if (core && ts.isVariableStatement(statement)) {
      for (const { name, initializer } of statement.declarationList.declarations) {
        if (
          !(statement.declarationList.flags & ts.NodeFlags.Const) ||
          (initializer &&
            ts.isNewExpression(initializer) &&
            (!initializer.arguments?.length || /cache|registry/i.test(name.getText())) &&
            /^(?:Weak)?(?:Map|Set)$/.test(initializer.expression.getText()))
        ) {
          emit(path, 'core-state', name.getText())
        }
      }
    }
  }

  function visit(node: ts.Node, evaluating: boolean, alias: boolean) {
    if (
      ts.isModuleDeclaration(node) &&
      ts.isStringLiteral(node.name) &&
      legacy(node.name.text)
    )
      emit(path, 'legacy-augmentation', node.name.text)
    if (
      (ts.isPropertyAssignment(node) || ts.isVariableDeclaration(node)) &&
      /^(?:\w*aliases?|alias|extraNodeModules|moduleNameMapper|resolveAlias)$/i.test(
        node.name.getText().replace(/['"]/g, '')
      )
    )
      alias = true
    if (
      ts.isBinaryExpression(node) &&
      /\.(?:alias|extraNodeModules)\b/.test(node.left.getText())
    )
      alias = true
    if (
      alias &&
      ts.isStringLiteralLike(node) &&
      legacy(node.text.replace(/^\^|\$$/g, ''))
    )
      emit(path, 'legacy-alias', node.text)

    if (portable && ts.isIdentifier(node) && !isProperty(node, ui)) {
      const name = node.text
      if (
        hosts.has(name) ||
        (ui && browserGlobals.has(name) && !ts.isPartOfTypeNode(node)) ||
        name === 'globalThis' ||
        (core && /^(?:process|global|__DEV__|Platform)$/.test(name))
      ) {
        // React ships ambient host stubs. Those are not lexical bindings.
        const symbol =
          ui && ts.isShorthandPropertyAssignment(node.parent)
            ? checker?.getShorthandAssignmentValueSymbol(node.parent)
            : checker?.getSymbolAtLocation(node)
        const local = symbol?.declarations?.some(
          (decl) =>
            !ui || !decl.getSourceFile().isDeclarationFile || decl.getSourceFile() === ast
        )
        if (!local && !runtimeSlot(node, path, checker)) {
          const access =
            name === 'globalThis' &&
            (ts.isElementAccessExpression(node.parent) ||
              ts.isPropertyAccessExpression(node.parent))
          emit(path, 'host-global', access ? node.parent.getText().slice(0, 100) : name)
        }
      }
    }
    if (ts.isFunctionLike(node) && !immediatelyInvoked(node)) evaluating = false
    if (evaluating) {
      if (ts.isCallExpression(node)) {
        const callee = node.expression.getText()
        const last = callee.split('.').at(-1)!
        const target = node.arguments[0]
        const exportAssignment =
          callee === 'Object.assign' && target?.getText() === 'module.exports'
        if (
          !exportAssignment &&
          !(
            entry &&
            callee === 'main' &&
            !node.arguments.length &&
            ts.isExpressionStatement(node.parent) &&
            ts.isIfStatement(node.parent.parent) &&
            node.parent.parent.thenStatement === node.parent &&
            node.parent.parent.expression.getText() === 'require.main === module'
          ) &&
          (ts.isExpressionStatement(node.parent) || effect.test(last))
        ) {
          emit(path, 'import-call', callee.slice(0, 100))
        }
      } else if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
        node.operatorToken.kind <= ts.SyntaxKind.LastAssignment
      ) {
        if (node.left.getText() !== 'module.exports')
          emit(path, 'import-write', node.left.getText().slice(0, 100))
      } else if (
        ts.isDeleteExpression(node) ||
        ts.isPostfixUnaryExpression(node) ||
        (ts.isPrefixUnaryExpression(node) &&
          [ts.SyntaxKind.PlusPlusToken, ts.SyntaxKind.MinusMinusToken].includes(
            node.operator
          ))
      ) {
        emit(path, 'import-write', node.getText().slice(0, 100))
      }
    }
    ts.forEachChild(node, (child) => visit(child, evaluating, alias))
  }
  visit(ast, checkEffects, false)
}
