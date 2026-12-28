import ts from 'typescript-api'
import type { DeclaredProps } from './api-public-contracts-family-api'

// Compare type syntax, preserving literal contents, callback parameters and
// nested unions. Only the outer optional property may omit undefined.
function canonical(text: string, optional: boolean) {
  const file = ts.createSourceFile(
    'prop.ts',
    'type P = ' + text,
    ts.ScriptTarget.Latest,
    true
  )
  const alias = file.statements[0]
  // TypeScript can recover a valid type node from malformed syntax.
  if (
    'parseDiagnostics' in file &&
    Array.isArray(file.parseDiagnostics) &&
    file.parseDiagnostics.length
  )
    return undefined
  if (!alias || !ts.isTypeAliasDeclaration(alias) || file.statements.length !== 1)
    return undefined
  function print(node: ts.Node, outer = false): string {
    if (ts.isParenthesizedTypeNode(node)) return print(node.type, outer)
    if (ts.isUnionTypeNode(node) || ts.isIntersectionTypeNode(node)) {
      const parts = node.types.filter(
        (part) =>
          !(
            outer &&
            optional &&
            ts.isUnionTypeNode(node) &&
            part.kind === ts.SyntaxKind.UndefinedKeyword
          )
      )
      const values = [...new Set(parts.map((part) => print(part)))].sort()
      if (values.length === 1) return values[0]
      return node.kind + '[' + values.join(',') + ']'
    }
    if (ts.isStringLiteral(node)) return JSON.stringify(node.text)
    if (ts.isQualifiedName(node) && node.left.getText() === 'React')
      return print(node.right)
    const children = node
      .getChildren(file)
      .filter(
        (child) =>
          child.kind !== ts.SyntaxKind.SemicolonToken &&
          child.kind !== ts.SyntaxKind.CommaToken
      )
    return children.length
      ? node.kind + '(' + children.map((c) => print(c)).join(',') + ')'
      : node.getText()
  }
  return print(alias.type, true)
}

export function siteTypeMatches(
  checker: ts.TypeChecker,
  props: DeclaredProps,
  key: string,
  component: string,
  type: string
) {
  const expected = props.get(key)!
  const optional = key.startsWith('?')
  const name = key.replace(/^\?/, '')
  const actual = canonical(type, optional)
  if (!actual) return false
  const matches = (value: string) => actual === canonical(value, optional)
  // Snapshot reports join overloads with " or ", which is also legal
  // inside a string literal. Compare the original types before formatting.
  if (matches([...(props.alternatives.get(key) ?? [expected])].join(' | '))) return true
  // The styled variant builder excludes undefined before wrapping the
  // input. Keep the wrapper visible without spelling out the intermediate.
  const variant =
    /^FlatStyleValue<NonNullable<([^<>]+) \| undefined>> \| undefined$/.exec(expected)
  if (
    variant &&
    !/\b(?:null|undefined)\b/.test(variant[1]) &&
    matches('FlatStyleValue<' + variant[1] + '>')
  )
    return true
  // An indexed access is a precise, short link to an otherwise enormous
  // structural type. Both the component and the property must agree.
  if (matches(`GetProps<typeof ${component}>['${name}']`)) return true

  const members = [...(props.members.get(key) ?? [])]
  if (members.length !== 1) return false
  const member = members[0]
  const decl = member.declarations?.[0]
  if (
    !decl ||
    member.declarations?.length !== 1 ||
    !ts.isPropertySignature(decl) ||
    !decl.type
  )
    return false
  // The checker sometimes expands a named alias (e.g. FlipProps). Only use
  // the author's short form if no mapped type or generic changed its meaning.
  const resolved = checker.getTypeOfSymbolAtLocation(member, decl)
  if (resolved !== checker.getTypeAtLocation(decl)) return false
  return matches(decl.type.getText().replace(/import\("[^"]+"\)\./g, ''))
}

export function declaredDefault(
  checker: ts.TypeChecker,
  props: DeclaredProps,
  key: string
) {
  for (const member of props.members.get(key) ?? []) {
    for (const tag of member.getJsDocTags(checker)) {
      if (tag.name !== 'default' && tag.name !== 'defaultValue') continue
      const value = tag.text
        ?.map((part) => part.text)
        .join('')
        .trim()
      if (value) return value
    }
  }
}
