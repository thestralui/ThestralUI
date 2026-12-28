import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript-ast'
import { originOf, renderSources } from './bindings'
import type { Finding, Project, Source } from './project'

interface Owner {
  file: string
  symbol: string
  hosts: string[]
}

const registry = 'repo/ci/gates/primitive-owners.json'
const isNativeHost = (name: string) =>
  /^(?:View|Text|TextInput|Pressable|Touchable\w*|Switch|Modal|Button|ScrollView|Image|ImageBackground|ActivityIndicator|FlatList|SectionList|SafeAreaView)$/.test(
    name
  )

function enclosingDeclaration(node: ts.Node) {
  for (let p = node.parent; p; p = p.parent) {
    if ((ts.isFunctionDeclaration(p) || ts.isClassDeclaration(p)) && p.name) return p
    if (ts.isVariableDeclaration(p) && ts.isIdentifier(p.name)) {
      if (
        ts.isSourceFile(p.parent.parent.parent) ||
        (p.initializer &&
          (ts.isArrowFunction(p.initializer) || ts.isFunctionExpression(p.initializer)))
      )
        return p
    }
  }
}

const rawNative = (origin: ReturnType<typeof originOf>) =>
  origin?.module &&
  /^(?:react-native|react-native-web)$/.test(origin.module) &&
  isNativeHost(origin.name)
    ? origin.name
    : undefined

export function checkOwnership(project: Project): Finding[] {
  const files = renderSources(project)
  const checker = project.checker
  const findings: Finding[] = []
  const emit = (path: string, detail: string, reason = detail) =>
    findings.push({ id: 'S-10', path, detail, reason })
  const owners: Owner[] = JSON.parse(readFileSync(join(project.root, registry), 'utf8'))
  const approved = new Map<ts.Declaration, Set<string>>()
  for (const { file, symbol, hosts } of owners) {
    const source = files.find((f) => f.path === file)
    const declarations = source?.ast.statements.flatMap((n): ts.Declaration[] =>
      ts.isVariableStatement(n)
        ? [...n.declarationList.declarations]
        : ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)
          ? [n]
          : []
    )
    const bound = declarations?.find(
      (d) => (d as ts.NamedDeclaration).name?.getText() === symbol
    )
    if (
      !bound ||
      !hosts?.length ||
      hosts.some((h) => !/^[a-zA-Z][\w:-]*$/.test(h)) ||
      approved.has(bound)
    ) {
      emit(registry, `owner-registry: invalid or duplicate owner ${file}#${symbol}`)
      continue
    }
    approved.set(bound, new Set(hosts))
  }

  const ownersWithRawHosts = new Set<ts.Declaration>()
  const rendered = new Map<ts.Declaration, number>()
  const uses: {
    file: Source
    scope: ts.Declaration | undefined
    target: ts.Declaration
    name: string
  }[] = []
  const scopeName = (scope?: ts.Declaration) =>
    (scope as ts.NamedDeclaration)?.name?.getText() ?? '(module)'
  for (const file of files) {
    function visit(node: ts.Node) {
      const opening = ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)
      let tag: ts.Node | undefined
      let role: string | undefined
      if (opening) {
        tag = node.tagName
        const roleProp = node.attributes.properties.find(
          (p) =>
            ts.isJsxAttribute(p) && /^(?:role|accessibilityRole)$/.test(p.name.getText())
        )
        if (roleProp && ts.isJsxAttribute(roleProp)) {
          const value = roleProp.initializer
          const literal = value && ts.isJsxExpression(value) ? value.expression : value
          if (literal && ts.isStringLiteralLike(literal)) role = literal.text
        }
      } else if (ts.isCallExpression(node) && node.arguments.length) {
        const callee = originOf(checker, node.expression)
        if (
          (callee?.module === 'react' && callee.name === 'createElement') ||
          (callee?.module?.startsWith('react/jsx') &&
            /^(?:jsx|jsxs|jsxDEV)$/.test(callee.name)) ||
          (callee?.module &&
            /^(?:@thestralui\/(?:core|web)|thestralui)$/.test(callee.module) &&
            callee.name === 'styled')
        ) {
          tag = node.arguments[0]
        }
      } else if (
        (ts.isPropertyAssignment(node) || ts.isJsxAttribute(node)) &&
        node.name.getText() === 'render'
      ) {
        const value = node.initializer
        const literal = value && ts.isJsxExpression(value) ? value.expression : value
        if (
          literal &&
          ts.isStringLiteralLike(literal) &&
          /^[a-z][\w-]*$/.test(literal.text)
        )
          tag = literal
      }
      if (tag) {
        const scope = enclosingDeclaration(node)
        if (scope) rendered.set(scope, (rendered.get(scope) ?? 0) + 1)
        const origin = originOf(checker, tag)
        let host =
          opening && ts.isIdentifier(tag) && /^[a-z]/.test(tag.text)
            ? tag.text
            : origin?.module === '(host)'
              ? origin.name
              : rawNative(origin)
        if (host && role) host += ':' + role
        if (host && (!scope || !approved.get(scope)?.has(host))) {
          emit(
            file.path,
            `${scopeName(scope)} primitive-owner ${host} (${tag.getText()})`
          )
          if (scope) ownersWithRawHosts.add(scope)
        } else if (origin?.decl) {
          uses.push({ file, scope, target: origin.decl, name: origin.name })
        }
      }
      if (ts.isExportDeclaration(node) && !node.isTypeOnly) {
        const spec = node.moduleSpecifier
        const fromNative =
          spec &&
          ts.isStringLiteralLike(spec) &&
          /^(?:react-native|react-native-web)$/.test(spec.text)
        if (node.exportClause && ts.isNamedExports(node.exportClause)) {
          for (const item of node.exportClause.elements) {
            if (item.isTypeOnly) continue
            const original = item.propertyName ?? item.name
            const host =
              fromNative && isNativeHost(original.text)
                ? original.text
                : rawNative(originOf(checker, item.name))
            if (host) emit(file.path, `primitive-reexport ${host} as ${item.name.text}`)
          }
        } else if (fromNative)
          emit(file.path, 'primitive-reexport * from ' + spec.getText())
      }
      if (
        ts.isExportAssignment(node) ||
        (ts.isVariableDeclaration(node) &&
          ts.isVariableStatement(node.parent.parent) &&
          node.parent.parent.modifiers?.some(
            (m) => m.kind === ts.SyntaxKind.ExportKeyword
          ))
      ) {
        const value = ts.isExportAssignment(node) ? node.expression : node.initializer
        const host = value && rawNative(originOf(checker, value))
        if (host)
          emit(
            file.path,
            `primitive-reexport ${host} as ${ts.isExportAssignment(node) ? 'default' : node.name.getText()}`
          )
      }
      ts.forEachChild(node, visit)
    }
    visit(file.ast)
  }

  const substitutes = new Set(
    [...ownersWithRawHosts].filter(
      (scope) =>
        rendered.get(scope) === 1 ||
        /Button|Input|Field|Dialog|Link|Toggle|Checkbox|Selector/.test(scopeName(scope))
    )
  )
  let before
  do {
    before = substitutes.size
    for (const { scope, target } of uses) {
      if (
        scope &&
        rendered.get(scope) === 1 &&
        !approved.has(scope) &&
        substitutes.has(target)
      )
        substitutes.add(scope)
    }
  } while (before !== substitutes.size)
  for (const { file, scope, target, name } of uses) {
    if (substitutes.has(target))
      emit(file.path, `${scopeName(scope)} local-substitute ${name}`)
  }
  return findings
}
