import { existsSync, readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { createProcessor } from '@mdx-js/mdx'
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

// Only rendered top-level tables count. MDX comments, inline examples and
// fenced code can contain the same JSX. Never execute page code.
const mdx = createProcessor()
export function mdxTables(page: string) {
  const text = page.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
  const tables: { heading: string; jsx: string }[] = []
  let heading = ''
  for (const node of mdx.parse(text).children) {
    const { start, end } = node.position!
    if (node.type === 'heading')
      heading = text.slice(start.offset, end.offset).replace(/^#+\s*/, '')
    if (node.type === 'mdxJsxFlowElement' && node.name === 'PropsTable')
      tables.push({ heading, jsx: text.slice(start.offset, end.offset) })
  }
  return tables.map(({ heading, jsx }) => {
    const file = ts.createSourceFile(
      'table.tsx',
      jsx,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    )
    const statement = file.statements[0]
    const table =
      statement && ts.isExpressionStatement(statement) ? statement.expression : undefined
    const tag =
      table &&
      (ts.isJsxSelfClosingElement(table)
        ? table
        : ts.isJsxElement(table)
          ? table.openingElement
          : undefined)
    let dynamic = !tag
    const attributes = new Map<string, ts.JsxAttribute>()
    for (const attr of tag?.attributes.properties ?? []) {
      if (!ts.isJsxAttribute(attr) || attributes.has(attr.name.getText())) dynamic = true
      else attributes.set(attr.name.getText(), attr)
    }
    function literal(name: string) {
      const attr = attributes.get(name)
      if (!attr) return ''
      if (attr.initializer && ts.isStringLiteral(attr.initializer))
        return attr.initializer.text
      dynamic = true
      return ''
    }
    const component = literal('component')
    const inherits = literal('inherits').split(/\s+/).filter(Boolean)
    const data = attributes.get('data')?.initializer
    const expr = data && ts.isJsxExpression(data) ? data.expression : undefined
    const rows: { name: string; type: string; defaultValue?: string }[] = []
    if (!expr || !ts.isArrayLiteralExpression(expr)) dynamic = true
    if (expr && ts.isArrayLiteralExpression(expr))
      for (const element of expr.elements) {
        if (!ts.isObjectLiteralExpression(element)) {
          dynamic = true
          continue
        }
        const props = new Map<string, string>()
        for (const p of element.properties) {
          if (!ts.isPropertyAssignment(p) || ts.isComputedPropertyName(p.name)) {
            dynamic = true
            continue
          }
          const key = ts.isStringLiteral(p.name) ? p.name.text : p.name.getText()
          if (!['name', 'type', 'default'].includes(key)) continue
          const value = p.initializer
          if (props.has(key)) dynamic = true
          if (ts.isStringLiteralLike(value)) props.set(key, value.text)
          else if (
            key === 'default' &&
            (ts.isNumericLiteral(value) ||
              value.kind === ts.SyntaxKind.TrueKeyword ||
              value.kind === ts.SyntaxKind.FalseKeyword)
          )
            props.set(key, value.getText())
          else dynamic = true
        }
        if (props.get('name') && props.get('type'))
          rows.push({
            name: props.get('name')!,
            type: props.get('type')!,
            defaultValue: props.get('default'),
          })
        else dynamic = true
      }
    return { heading, component, inherits, rows, dynamic }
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
