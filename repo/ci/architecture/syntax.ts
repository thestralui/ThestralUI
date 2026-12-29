import ts from 'typescript-ast'
import type { Project, Source } from '../../../ci/probes/architecture/project'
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
const effect =
  /^(?:addEventListener|addListener|listen|subscribe|observe|register|install|setInterval|setTimeout|requestAnimationFrame|queueMicrotask|push|set|add|on|defineProperty|assign)$/

function immediatelyInvoked(node: ts.Node) {
  let current = node
  while (ts.isParenthesizedExpression(current.parent)) current = current.parent
  return ts.isCallExpression(current.parent) && current.parent.expression === current
}

function isProperty(node: ts.Identifier) {
  const parent = node.parent
  return (
    (ts.isQualifiedName(parent) && parent.right === node) ||
    (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
    (ts.isPropertyAssignment(parent) && parent.name === node) ||
    (ts.isPropertySignature(parent) && parent.name === node) ||
    (ts.isBindingElement(parent) && parent.propertyName === node)
  )
}

export function inspectSyntax(
  project: Project | undefined,
  file: Source,
  ring: string,
  emit: Emit
) {
  const { ast, path } = file
  const core = ring === 'core'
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

    if (portable && ts.isIdentifier(node) && !isProperty(node)) {
      const name = node.text
      if (
        hosts.has(name) ||
        name === 'globalThis' ||
        (core && /^(?:process|global|__DEV__|Platform)$/.test(name))
      ) {
        // Ignore locally bound names. The project checker has no ambient libraries.
        if (!project?.checker.getSymbolAtLocation(node)?.declarations?.length) {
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
