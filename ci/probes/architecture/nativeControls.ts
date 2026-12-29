import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript-ast'
import type { Finding, Project, Source } from './project'

const library =
  /^(?:packages\/(?:ui|core|thestralui|platforms\/[^/]+|integrations\/[^/]+\/[^/]+)|devtools\/(?:cli(?:\/[^/]+)?|create-thestralui|editor\/(?:language-service|vscode)|eslint-plugin))\/src\//
const mobile = /\.(?:ios|android|native)\.[cm]?[jt]sx?$/
const drawn =
  /(?:^|\/)(?:[^/]*(?:drawn|portable|fallback|same[-_]?style)[^/]*|PresentationSurface|PresentationButton|optionalNativeView|GaugeLabels|WebViewFrame|PlainFrame|SolidFrame)(?:\.[cm]?[jt]sx?)?(?:\/|$)/i

export function checkNativeControls(project: Project) {
  const findings: Finding[] = []
  const seen = new Set<string>()
  function report(path: string, line: number, detail: string) {
    const key = [path, line, detail].join('/')
    if (seen.has(key)) return
    seen.add(key)
    findings.push({ id: 'S-18', path, line, detail, reason: 'Native control isolation' })
  }
  function line(file: Source, node: ts.Node) {
    return file.ast.getLineAndCharacterOfPosition(node.getStart(file.ast)).line + 1
  }

  const sources = project.files.filter((file) => library.test(file.path))
  const implementations = new Set<Source>()
  for (const file of sources) {
    if (file.path === 'packages/platforms/native/src/environment/readPlatform.ts')
      continue
    const names = new Set(['Platform'])
    function isPlatform(node: ts.Expression): boolean {
      if (ts.isIdentifier(node)) return names.has(node.text)
      if (ts.isPropertyAccessExpression(node)) return node.name.text === 'Platform'
      if (ts.isElementAccessExpression(node))
        return (
          ts.isStringLiteralLike(node.argumentExpression) &&
          node.argumentExpression.text === 'Platform'
        )
      return (
        (ts.isParenthesizedExpression(node) ||
          ts.isAsExpression(node) ||
          ts.isNonNullExpression(node)) &&
        isPlatform(node.expression)
      )
    }
    for (const imp of file.ast.statements) {
      if (!ts.isImportDeclaration(imp)) continue
      const imports = imp.importClause?.namedBindings
      if (!imports || !ts.isNamedImports(imports)) continue
      for (const binding of imports.elements)
        if (binding.propertyName?.text === 'Platform') names.add(binding.name.text)
    }
    function inspect(node: ts.Node) {
      // A shared file can own a native adapter without a .native extension.
      if (
        ts.isIdentifier(node) &&
        ['controlHost', 'nativeControlView', 'resolveControl', 'navigationHost'].includes(
          node.text
        )
      )
        implementations.add(file)
      if (
        (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) &&
        [
          'requireNativeViewManager',
          'requireNativeView',
          'requireNativeComponent',
          'requireNativeModule',
          'requireOptionalNativeModule',
        ].includes(node.text) &&
        ![
          'packages/integrations/system-ui/expo-modules/src/resolve-host.ts',
          'packages/integrations/system-ui/expo-modules/src/optional-view.ts',
        ].includes(file.path)
      ) {
        report(
          file.path,
          line(file, node),
          'Register native views in the control table and use controlHost'
        )
      }
      if (
        (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) &&
        /^(?:is)?(?:[a-zA-Z]*(?:glass|native|system|control|material|view|button|presentation|picker|menu))[a-zA-Z]*Available$/i.test(
          node.text
        )
      )
        report(
          file.path,
          line(file, node),
          'Use the control table instead of ' + node.text
        )
      if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
        const key = ts.isPropertyAccessExpression(node)
          ? node.name.text
          : ts.isStringLiteralLike(node.argumentExpression) &&
            node.argumentExpression.text
        const base = node.expression
        if (
          file.path !==
            'packages/thestralui/src/setup/constants/controlCapabilities.ts' &&
          key === 'modules' &&
          ((ts.isIdentifier(base) && base.text === 'expo') ||
            (ts.isPropertyAccessExpression(base) && base.name.text === 'expo'))
        )
          report(
            file.path,
            line(file, node),
            'Read the startup snapshot instead of the Expo registry'
          )
        if (key === 'Version' && isPlatform(base))
          report(
            file.path,
            line(file, node),
            'Read the startup capabilities instead of Platform.Version'
          )
      }
      if (ts.isVariableDeclaration(node) && node.initializer) {
        const platform = isPlatform(node.initializer)
        if (ts.isIdentifier(node.name) && platform) names.add(node.name.text)
        if (ts.isObjectBindingPattern(node.name)) {
          for (const binding of node.name.elements) {
            const key = binding.propertyName ?? binding.name
            if (!ts.isIdentifier(key) && !ts.isStringLiteralLike(key)) continue
            if (key.text === 'Platform' && ts.isIdentifier(binding.name))
              names.add(binding.name.text)
            if (platform && key.text === 'Version')
              report(
                file.path,
                line(file, binding),
                'Read the startup capabilities instead of Platform.Version'
              )
          }
        }
      }
      ts.forEachChild(node, inspect)
    }
    inspect(file.ast)
  }

  // Walk actual runtime edges including re-exports, require() and dynamic import().
  // A type-only dependency cannot put the portable implementation in a bundle.
  for (const platform of ['ios', 'android'] as const) {
    const reachable = new Set(
      sources.filter(
        (file) =>
          (mobile.test(file.path) || implementations.has(file)) &&
          !drawn.test(file.path) &&
          !file.path.includes('.' + (platform === 'ios' ? 'android' : 'ios') + '.')
      )
    )
    for (const file of reachable) {
      for (const edge of file.imports) {
        if (!edge.runtime) continue
        const next = project.resolve(file, edge.specifier, platform, edge.mode)
        if (drawn.test(edge.specifier) || (next && drawn.test(next.path))) {
          report(
            file.path,
            line(file, edge.node),
            'Native code imports a drawn implementation: ' + edge.specifier
          )
        } else if (next && library.test(next.path)) reachable.add(next)
      }
    }
  }

  // Swift still needs availability guards to typecheck new APIs. Only the
  // compatibility helper can use availability alone to choose a glass design.
  for (const pkg of project.packages) {
    if (!library.test(pkg.dir + '/src/')) continue
    const dir = join(project.root, pkg.dir, 'ios')
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
      if (!name.endsWith('.swift')) continue
      const path = pkg.dir + '/ios/' + name
      // Preserve line numbers. A comment or a nested closure before the glass
      // API must not terminate the availability branch being inspected.
      const text = readFileSync(join(dir, name), 'utf8').replace(
        /\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
        (comment) => comment.replace(/[^\n]/g, ' ')
      )
      const helper =
        path ===
        'packages/integrations/system-ui/expo-modules/ios/glass/GlassButtonAppearance.swift'
      for (const match of text.matchAll(
        /UIDesignRequiresCompatibility|glassButtonsAvailable|(?:if|guard)\s+#(?:un)?available\(\s*iOS\s+26(?:\.\d+)?,\s*\*\s*\)[^{]*\{/g
      )) {
        const line = text.slice(0, match.index).split('\n').length
        if (!match[0].includes('#')) {
          if (!helper) report(path, line, 'Use the shared Liquid Glass capability')
          continue
        }
        const start = match.index + match[0].length
        let depth = 1
        let end = start
        while (end < text.length && depth > 0) {
          if (text[end] === '{') depth++
          if (text[end] === '}') depth--
          end++
        }
        const body = text.slice(start, end)
        if (
          /\b(?:prominentGlass|glassProminent|glass|glassEffect|UIGlassEffect|UIGlassContainerEffect)\b/.test(
            body
          ) &&
          !/\bliquidGlassActive\b/.test(match[0])
        )
          report(
            path,
            line,
            'Glass selection requires the shared Liquid Glass capability'
          )
      }
    }
  }
  return findings
}
