import { existsSync, readFileSync } from 'node:fs'
import { basename } from 'node:path'
import ts from 'typescript-api'

export const storyPattern = /^code\/test-app\/src\/(?:families|usecases)\/.+\.tsx?$/
export const testPattern =
  /^code\/(?:ui\/components-test|test-app\/(?:tests|e2e))\/.+\.test\.[cm]?[jt]sx?$/

export function evidenceFiles() {
  const stories = [
    ...new Bun.Glob('code/test-app/src/families/**/*Fixture.tsx').scanSync('.'),
  ].sort()
  const tests = ['code/ui/components-test', 'code/test-app/tests', 'code/test-app/e2e']
    .flatMap((dir) => [...new Bun.Glob(dir + '/**/*.test.{ts,tsx,js,jsx}').scanSync('.')])
    .sort()
  const cases = [
    ...new Bun.Glob('code/test-app/src/usecases/**/*.{ts,tsx}').scanSync('.'),
  ].sort()
  return { stories, tests, cases }
}

// Resolve imported local names, including aliased imports and shadowing, without loading the application.
export function evidenceIndex(paths: string[], fixtures: string[]) {
  const all = [...new Set([...paths, ...fixtures])].filter(existsSync)
  const program = ts.createProgram(all, {
    noResolve: true,
    noLib: true,
    types: [],
    jsx: ts.JsxEmit.Preserve,
    allowJs: true,
  })
  const checker = program.getTypeChecker()
  const references = new Map<string, Set<string>>()
  const launches = new Map<string, Set<string>>()
  const byName = new Map(
    fixtures.map((path) => [basename(path).replace(/\.[^.]+$/, ''), path])
  )
  for (const path of all) {
    const file = program.getSourceFile(path)!
    const imports = new Map<ts.Symbol, string>(),
      used = new Set<string>(),
      cases = new Set<string>()
    for (const statement of file.statements) {
      if (
        !ts.isImportDeclaration(statement) ||
        !ts.isStringLiteral(statement.moduleSpecifier)
      )
        continue
      const clause = statement.importClause
      if (
        clause?.isTypeOnly ||
        !clause?.namedBindings ||
        !ts.isNamedImports(clause.namedBindings)
      )
        continue
      for (const binding of clause.namedBindings.elements) {
        const symbol = checker.getSymbolAtLocation(binding.name)
        if (symbol && !binding.isTypeOnly)
          imports.set(
            symbol,
            statement.moduleSpecifier.text +
              ':' +
              (binding.propertyName ?? binding.name).text
          )
      }
    }
    function visit(node: ts.Node) {
      if (ts.isImportDeclaration(node) || ts.isTypeNode(node)) return
      if (ts.isIdentifier(node)) {
        const symbol = checker.getSymbolAtLocation(node)
        const key = symbol && imports.get(symbol)
        if (key) used.add(key)
      }
      if (
        ts.isCallExpression(node) &&
        /^(?:setupPage|setupPageWithAnimationDriver)$/.test(node.expression.getText())
      ) {
        const config = node.arguments.find(ts.isObjectLiteralExpression)
        const strings = new Map(
          config?.properties.flatMap((p) =>
            ts.isPropertyAssignment(p) && ts.isStringLiteral(p.initializer)
              ? [[p.name.getText(), p.initializer.text] as const]
              : []
          ) ?? []
        )
        const name = strings.get('name')
        const fixture = name && byName.get(name)
        if (fixture) cases.add(fixture)
      }
      if (
        ts.isCallExpression(node) &&
        /^(?:safeLaunchApp|device\.launchApp|page\.goto)$/.test(node.expression.getText())
      ) {
        function urls(n: ts.Node) {
          if (
            ts.isPropertyAssignment(n) &&
            n.name.getText() === 'directUseCase' &&
            ts.isStringLiteralLike(n.initializer)
          ) {
            const fixture = byName.get(n.initializer.text)
            if (fixture) cases.add(fixture)
          }
          if (ts.isStringLiteralLike(n)) {
            const match = /[?&]test=([\w]+)/.exec(n.text)
            const fixture = match && byName.get(match[1])
            if (fixture) cases.add(fixture)
          }
          ts.forEachChild(n, urls)
        }
        node.arguments.forEach(urls)
      }
      ts.forEachChild(node, visit)
    }
    visit(file)
    references.set(path, used)
    launches.set(path, cases)
  }
  for (const [path, cases] of launches) {
    for (const fixture of cases)
      for (const symbol of references.get(fixture) ?? [])
        references.get(path)!.add(symbol)
  }
  return references
}

// The website uses literal MDX PropsTable arrays. Parse the JSX expression, never execute page code.
export function mdxTables(path: string) {
  const text = readFileSync(path, 'utf8').replace(/^```[^\n]*\n[\s\S]*?^```[^\n]*$/gm, '')
  return [...text.matchAll(/<PropsTable\b/g)].map((match) => {
    const heading =
      [...text.slice(0, match.index).matchAll(/^#{2,5}\s+(.+)$/gm)].pop()?.[1] ?? ''
    const tail = text.slice(match.index)
    const file = ts.createSourceFile(
      'table.tsx',
      tail,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    )
    const statement = file.statements[0]
    const table =
      statement && ts.isExpressionStatement(statement) ? statement.expression : undefined
    // Adjacent MDX can follow the element and be parsed as a binary expression. Find its first opening tag.
    function first(n: ts.Node): ts.JsxOpeningLikeElement | undefined {
      if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) return n
      return ts.forEachChild(n, first)
    }
    const tag = table && first(table)
    const attr = tag?.attributes.properties.find(
      (p) => ts.isJsxAttribute(p) && p.name.getText() === 'data'
    )
    const expr =
      attr &&
      ts.isJsxAttribute(attr) &&
      attr.initializer &&
      ts.isJsxExpression(attr.initializer)
        ? attr.initializer.expression
        : undefined
    const rows: { name: string; type: string }[] = []
    let dynamic = !expr || !ts.isArrayLiteralExpression(expr)
    if (expr && ts.isArrayLiteralExpression(expr))
      for (const element of expr.elements) {
        if (!ts.isObjectLiteralExpression(element)) {
          dynamic = true
          continue
        }
        const props = new Map(
          element.properties.flatMap((p) =>
            ts.isPropertyAssignment(p) && ts.isStringLiteralLike(p.initializer)
              ? [[p.name.getText(), p.initializer.text] as const]
              : []
          )
        )
        if (props.has('name') && props.has('type'))
          rows.push({ name: props.get('name')!, type: props.get('type')! })
        else dynamic = true
      }
    return { heading, rows, dynamic }
  })
}

// A scenario ID is the test's declared title, scoped by its file.
export function scenarioTitles(path: string) {
  const titles = new Set<string>()
  if (!existsSync(path)) return titles
  const source = ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true
  )
  function visit(node: ts.Node) {
    if (ts.isCallExpression(node) && /^(?:test|it)$/.test(node.expression.getText())) {
      const title = node.arguments[0]
      if (title && ts.isStringLiteralLike(title)) titles.add(title.text.trim())
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return titles
}

// A layout wrapper or provider may appear in an unrelated scenario. The file or an
// executed test title must also name the family or its binding.
export function coversFamily(
  path: string,
  family: string,
  binding: string,
  titles: Iterable<string>
) {
  const names = [family, binding.split(':').pop()!].filter(
    (s) => s && !['Root', 'Item'].includes(s)
  )
  const words = [
    basename(path)
      .replace(/\.test\..+$/, '')
      .replace(/Fixture\.tsx?$/, ''),
    ...titles,
  ]
  const normal = (value: string) => value.replace(/[^a-z0-9]/gi, '').toLowerCase()
  return words.some((word) => names.some((name) => normal(word).includes(normal(name))))
}
