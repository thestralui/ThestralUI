import ts from 'typescript-ast'
import { providedPeers } from './config'

// Scan syntax nodes so comments and strings cannot create dependencies.
// A non-literal loader would escape the install-time dependency check.
export function importLiterals(source: string, file: string) {
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
  const literals: ts.StringLiteralLike[] = []
  function add(node: ts.Node | undefined) {
    if (!node || !ts.isStringLiteralLike(node)) {
      throw Error(`Non-literal registry import in ${file}`)
    }
    literals.push(node)
  }
  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier) add(node.moduleSpecifier)
    } else if (ts.isExternalModuleReference(node)) {
      add(node.expression)
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      add(node.argument.literal)
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      add(node.arguments[0])
    }
    ts.forEachChild(node, visit)
  }
  visit(ast)
  return literals
}

export function extractImportSpecifiers(source: string): string[] {
  return [...new Set(importLiterals(source, 'skin.tsx').map((node) => node.text))]
}

// npm package name for a bare/scoped specifier:
//   'thestralui'                 -> 'thestralui'
//   '@thestralui/presets'             -> '@thestralui/presets'
//   '@thestralui/presets/v6'   -> '@thestralui/presets'
//   'react-native/Libraries'  -> 'react-native'
export function packageNameOf(spec: string): string {
  if (spec.startsWith('@')) {
    const [scope, name] = spec.split('/')
    return name ? `${scope}/${name}` : scope
  }
  return spec.split('/')[0]
}

function isRelative(spec: string): boolean {
  return spec.startsWith('.') || spec.startsWith('/')
}

type ClassifiedDeps = {
  // external npm packages this skin needs installed (sorted, deduped)
  dependencies: string[]
  // relative specifiers (resolved elsewhere: sibling skins -> registry deps,
  // other local files -> bundled into the item)
  relatives: string[]
}

// classify a skin's imports into npm dependencies vs relative imports.
// `react`/`react-native` and friends are peer responsibilities of the app and
// are excluded from per-item dependencies.
export function classifyDependencies(source: string): ClassifiedDeps {
  const specs = extractImportSpecifiers(source)
  const deps = new Set<string>()
  const relatives = new Set<string>()
  for (const spec of specs) {
    if (isRelative(spec)) {
      relatives.add(spec)
      continue
    }
    const pkg = packageNameOf(spec)
    if (providedPeers.has(pkg)) continue
    deps.add(pkg)
  }
  return {
    dependencies: [...deps].sort(),
    relatives: [...relatives].sort(),
  }
}
