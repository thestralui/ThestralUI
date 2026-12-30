import ts from 'typescript-ast'
import { exportTarget, type Finding, type Project, type Source } from './project'

const nativeSuffix = /\.(?:native|ios|android|windows|macos)(?:\.[cm]?[jt]sx?)?$/
const webSuffix = /\.web(?:\.[cm]?[jt]sx?)?$/
const uiSource =
  /^(?:packages\/(?:core|ui|thestralui)|devtools\/(?:cli(?:\/[^/]+)?|create-thestralui|editor\/(?:language-service|vscode)|eslint-plugin))\//
const testSource =
  /\/(?:__tests__|__fixtures__|tests?|fixtures?)\/|\.(?:spec|test|stories)\./
const nativeModule =
  /^(?:react-native(?:\/|$)|@react-native\/|@floating-ui\/react-native(?:\/|$)|@thestralui\/native(?:\/|$))/
const webModule =
  /^(?:react-dom|react-aria-components|react-native-web|@floating-ui\/react-dom|next)(?:\/|$)/
const domGlobal =
  /^(?:document|window|HTMLElement|HTML\w+Element|SVG\w*Element|Document|DocumentFragment|Element|Node|DOMParser|DOMRect|MouseEvent|PointerEvent|KeyboardEvent|FocusEvent|MutationObserver|IntersectionObserver|ResizeObserver|getComputedStyle|matchMedia)$/
type Platform = 'web' | 'native'

function constInitializer(decl: ts.Declaration | undefined) {
  return decl && ts.isVariableDeclaration(decl) && decl.parent.flags & ts.NodeFlags.Const
    ? decl.initializer
    : undefined
}

function globalMember(node: ts.Node | undefined, checker: ts.TypeChecker) {
  if (
    !node ||
    !(ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node))
  )
    return
  if (
    !ts.isIdentifier(node.expression) ||
    node.expression.text !== 'globalThis' ||
    checker.getSymbolAtLocation(node.expression)?.declarations?.length
  )
    return
  const key = ts.isPropertyAccessExpression(node)
    ? node.name.text
    : ts.isStringLiteralLike(node.argumentExpression) && node.argumentExpression.text
  if (key && domGlobal.test(key)) return key
}

function platformFiles(project: Project, platform: Platform) {
  const files = new Set<Source>()
  const workspaces = new Set<string>()
  const suffix = platform === 'web' ? webSuffix : nativeSuffix
  for (const file of project.files) {
    if (testSource.test(file.path)) continue
    if (suffix.test(file.path)) files.add(file)
    if (!uiSource.test(file.path) || workspaces.has(file.pkg.name)) continue
    workspaces.add(file.pkg.name)
    const keys = Object.keys(file.pkg.manifest.exports ?? {}).filter((key) =>
      key.startsWith('./')
    )
    for (const key of ['.', ...keys]) {
      const entry = project.resolve(file, file.pkg.name + key.slice(1), platform)
      if (entry) files.add(entry)
    }
  }
  for (const file of files) {
    for (const edge of file.imports) {
      if (!edge.runtime) continue
      const imported = project.resolve(file, edge.specifier, platform, edge.mode)
      if (imported && !testSource.test(imported.path)) files.add(imported)
    }
  }
  return files
}

// Establish the guard's polarity. "flag || other" cannot protect its true branch.
function provesWeb(
  node: ts.Expression,
  truth: boolean,
  global: string,
  project: Project,
  seen = new Set<ts.Node>()
): boolean {
  if (seen.has(node)) return false
  seen = new Set(seen).add(node)
  const { checker } = project
  const proves = (expr: ts.Expression, value: boolean) =>
    provesWeb(expr, value, global, project, seen)
  if (ts.isParenthesizedExpression(node)) return proves(node.expression, truth)
  if (
    ts.isPrefixUnaryExpression(node) &&
    node.operator === ts.SyntaxKind.ExclamationToken
  )
    return proves(node.operand, !truth)
  if (ts.isIdentifier(node)) {
    let decl = checker.getSymbolAtLocation(node)?.declarations?.[0]
    if (decl && ts.isImportSpecifier(decl)) {
      const module = decl.parent.parent.parent.moduleSpecifier
      if (!ts.isStringLiteral(module)) return false
      const imported = (decl.propertyName ?? decl.name).text
      if (
        truth &&
        /^@thestralui\/(constants|core|web)$/.test(module.text) &&
        ['isWeb', 'isBrowser', 'isWebTouchable'].includes(imported)
      )
        return true
      // The shared TypeChecker resolves web modules. Read the native export's initializer.
      const file = project.files.find((f) => f.ast === node.getSourceFile())
      const target = file && project.resolve(file, module.text, 'native')
      const symbol = target && checker.getSymbolAtLocation(target.ast)
      decl =
        symbol &&
        checker.getExportsOfModule(symbol).find((s) => s.name === imported)
          ?.valueDeclaration
      if (decl?.getSourceFile() !== target?.ast) return false
    }
    const initializer = constInitializer(decl)
    if (initializer) return proves(initializer, truth)
  }
  if (truth && globalMember(node, checker) === global) return true
  if (
    truth &&
    global === 'document' &&
    ts.isPropertyAccessExpression(node) &&
    node.name.text === 'document' &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === 'window' &&
    !checker.getSymbolAtLocation(node.expression)?.declarations?.length
  )
    return true
  if (!ts.isBinaryExpression(node)) return false
  const op = node.operatorToken.kind
  if (op === ts.SyntaxKind.AmpersandAmpersandToken || op === ts.SyntaxKind.BarBarToken) {
    const left = proves(node.left, truth)
    return truth === (op === ts.SyntaxKind.AmpersandAmpersandToken)
      ? left || proves(node.right, truth)
      : left && proves(node.right, truth)
  }
  if (
    op !== ts.SyntaxKind.EqualsEqualsEqualsToken &&
    op !== ts.SyntaxKind.ExclamationEqualsEqualsToken &&
    op !== ts.SyntaxKind.EqualsEqualsToken &&
    op !== ts.SyntaxKind.ExclamationEqualsToken
  )
    return false
  const equal =
    truth ===
    (op === ts.SyntaxKind.EqualsEqualsEqualsToken ||
      op === ts.SyntaxKind.EqualsEqualsToken)
  const [expr, value] = ts.isStringLiteral(node.left)
    ? [node.right, node.left]
    : [node.left, node.right]
  if (!ts.isStringLiteral(value)) return false
  if (ts.isTypeOfExpression(expr)) {
    const operand = expr.expression
    const binding = ts.isIdentifier(operand) && checker.getSymbolAtLocation(operand)
    const name = binding
      ? globalMember(constInitializer(binding.valueDeclaration), checker)
      : (globalMember(operand, checker) ?? operand.getText())
    if (name === global)
      return equal ? value.text !== 'undefined' : value.text === 'undefined'
  }
  return (
    expr.getText() === 'process.env.THESTRALUI_TARGET' &&
    (equal ? value.text === 'web' : value.text === 'native')
  )
}

function exits(node: ts.Statement): boolean {
  if (ts.isBlock(node) && node.statements.length)
    return exits(node.statements[node.statements.length - 1])
  return ts.isReturnStatement(node) || ts.isThrowStatement(node)
}

function guarded(node: ts.Node, global: string, project: Project): boolean {
  const proves = (expr: ts.Expression, truth: boolean) =>
    provesWeb(expr, truth, global, project)
  for (let child = node, par = node.parent; par; child = par, par = par.parent) {
    if (
      ts.isIfStatement(par) &&
      child !== par.expression &&
      proves(par.expression, child === par.thenStatement)
    )
      return true
    if (
      ts.isConditionalExpression(par) &&
      child !== par.condition &&
      proves(par.condition, child === par.whenTrue)
    )
      return true
    if (ts.isBinaryExpression(par) && child === par.right) {
      if (
        par.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken &&
        proves(par.left, true)
      )
        return true
      if (par.operatorToken.kind === ts.SyntaxKind.BarBarToken && proves(par.left, false))
        return true
    }
    if (ts.isBlock(par)) {
      for (const stmt of par.statements) {
        if (stmt === child) break
        if (
          ts.isIfStatement(stmt) &&
          exits(stmt.thenStatement) &&
          proves(stmt.expression, false)
        )
          return true
      }
    }
  }
  return false
}

function domAccesses(
  file: Source,
  project: Project,
  fail: (node: ts.Node, detail: string, reason: string) => void
) {
  const { checker } = project
  function visit(node: ts.Node) {
    if (
      ts.isTypeNode(node) ||
      ts.isInterfaceDeclaration(node) ||
      ts.isTypeAliasDeclaration(node) ||
      ts.isImportDeclaration(node) ||
      ts.isExportDeclaration(node)
    )
      return
    let name = globalMember(node, checker)
    const parent = node.parent
    if (
      name &&
      ts.isBinaryExpression(parent) &&
      parent.left === node &&
      parent.operatorToken.kind === ts.SyntaxKind.EqualsToken
    )
      return
    if (
      name &&
      ts.isVariableDeclaration(parent) &&
      ts.isIdentifier(parent.name) &&
      constInitializer(parent) === node
    ) {
      // Keep exported probes visible since their consumers may be outside this project.
      const module = checker.getSymbolAtLocation(file.ast)
      const binding = checker.getSymbolAtLocation(parent.name)
      if (
        !module ||
        !checker
          .getExportsOfModule(module)
          .some(
            (s) =>
              (s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s) ===
              binding
          )
      )
        return
    }
    let capability = !!name
    if (ts.isIdentifier(node)) {
      const symbol = ts.isShorthandPropertyAssignment(parent)
        ? checker.getShorthandAssignmentValueSymbol(parent)
        : checker.getSymbolAtLocation(node)
      const isLocal =
        symbol && symbol.flags & (ts.SymbolFlags.Value | ts.SymbolFlags.Alias)
      if (
        domGlobal.test(node.text) &&
        !isLocal &&
        !(ts.isPropertyAccessExpression(parent) && parent.name === node) &&
        !(ts.isPropertyAssignment(parent) && parent.name === node)
      )
        name = node.text
      else if (symbol?.valueDeclaration && symbol.valueDeclaration !== parent) {
        name = globalMember(constInitializer(symbol.valueDeclaration), checker)
        capability = !!name
      }
    }
    const probe =
      capability &&
      ((ts.isIfStatement(parent) && parent.expression === node) ||
        (ts.isConditionalExpression(parent) && parent.condition === node) ||
        (ts.isBinaryExpression(parent) &&
          parent.left === node &&
          (parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ||
            parent.operatorToken.kind === ts.SyntaxKind.BarBarToken)) ||
        (ts.isPrefixUnaryExpression(parent) &&
          parent.operator === ts.SyntaxKind.ExclamationToken) ||
        ((ts.isPropertyAccessExpression(parent) ||
          ts.isElementAccessExpression(parent) ||
          ts.isCallExpression(parent)) &&
          parent.expression === node &&
          !!parent.questionDotToken))
    if (
      name &&
      !probe &&
      !ts.isTypeOfExpression(parent) &&
      !guarded(node, name, project)
    ) {
      const expression = node.parent
        .getText()
        .split('\n')
        .map((s) => s.trim())
        .join(' ')
      fail(
        node,
        `native DOM access: ${expression}`,
        `Native resolution includes ${file.pkg.name}'s ${name} access in ${expression}. Verify the caller's web-only precondition before moving it to a platform implementation.`
      )
    }
    ts.forEachChild(node, visit)
  }
  visit(file.ast)
}

export function checkPlatform(project: Project): Finding[] {
  const web = platformFiles(project, 'web')
  const native = platformFiles(project, 'native')
  const findings: Finding[] = []
  const packages = new Map(project.packages.map((pkg) => [pkg.name, pkg]))
  for (const file of project.files) {
    if (testSource.test(file.path)) continue
    // Check detached web modules too. An unsuffixed helper reached only via the native graph is a native implementation.
    const onWeb =
      web.has(file) ||
      (uiSource.test(file.path) && !native.has(file) && !nativeSuffix.test(file.path))
    const onNative = native.has(file)
    const fail = (node: ts.Node, detail: string, reason: string) =>
      findings.push({
        id: 'S-11',
        path: file.path,
        line: file.ast.getLineAndCharacterOfPosition(node.getStart()).line + 1,
        detail,
        reason,
      })
    for (const { specifier, runtime, node } of file.imports) {
      if (!runtime) continue
      const pkgName = specifier
        .split('/')
        .slice(0, specifier.startsWith('@') ? 2 : 1)
        .join('/')
      const entries = packages.get(pkgName)?.manifest.exports
      const subpath = '.' + specifier.slice(pkgName.length)
      const nativeEntry = exportTarget(entries, subpath, 'native')
      const webEntry = exportTarget(entries, subpath, 'web')
      const relative = specifier.startsWith('.')
      const webSource = relative && project.resolve(file, specifier, 'web')
      const nativeSource = relative && project.resolve(file, specifier, 'native')
      if (
        onWeb &&
        (nativeModule.test(specifier) ||
          specifier === 'react-native-web' ||
          nativeSuffix.test(specifier) ||
          (nativeEntry && !webEntry) ||
          (nativeSource && !webSource && nativeSuffix.test(nativeSource.path)))
      ) {
        fail(
          node,
          `web imports ${specifier}`,
          `${file.pkg.name} currently loads ${specifier} in its web source. Preserve adapter compatibility when separating this import.`
        )
      }
      if (
        onNative &&
        (webModule.test(specifier) ||
          webSuffix.test(specifier) ||
          (webEntry && !nativeEntry) ||
          (webSource && !nativeSource && webSuffix.test(webSource.path))) &&
        (nativeSuffix.test(file.path) || !guarded(node, '', project))
      ) {
        fail(
          node,
          `native imports ${specifier}`,
          `${file.pkg.name}'s native graph includes the ${specifier} renderer. Move the consuming code to a web entry with a native implementation.`
        )
      }
    }
    if (onNative) domAccesses(file, project, fail)
  }
  return findings
}
