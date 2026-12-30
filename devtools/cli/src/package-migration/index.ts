import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { ts } from 'ts-morph'
import { destination, packageName, registrations } from './routes'

type Options = { privateUI?: boolean; write?: boolean }
type Edit = { start: number; end: number; text: string }
type Notice = (message: string) => void
type Targets = Map<string, Set<string>>

function record(targets: Targets, old: string, target: string) {
  const name = packageName(old)
  const next = targets.get(name) ?? new Set<string>()
  next.add(packageName(target))
  targets.set(name, next)
}

function moduleLiteral(node: ts.StringLiteralLike): boolean {
  const parent = node.parent
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) {
    return parent.moduleSpecifier === node
  }
  if (ts.isModuleDeclaration(parent) || ts.isExternalModuleReference(parent)) return true
  if (ts.isLiteralTypeNode(parent) && ts.isImportTypeNode(parent.parent)) return true
  if (ts.isCallExpression(parent) && parent.arguments[0] === node) {
    return (
      parent.expression.kind === ts.SyntaxKind.ImportKeyword ||
      /^(require(\.resolve)?|(?:vi|jest)\.(?:mock|unmock|doMock|doUnmock))$/.test(
        parent.expression.getText()
      )
    )
  }
  // Include explicit bundler aliases, leaving arbitrary UI strings alone.
  return !!ts.findAncestor(
    parent,
    (ancestor) =>
      ts.isPropertyAssignment(ancestor) &&
      ['alias', 'paths', 'components'].includes(
        ancestor.name.getText().replace(/['"]/g, '')
      )
  )
}

// The positioning integration keeps useFloating but drops the former interaction API.
const floatingInteractions = new Set(
  'FloatingOverrideContext UseFloatingProps UseFloatingFn UseFloatingOverrideFn useFloatingRaw createFloatingEvents PopupTriggerMap useInteractions useHover safePolygon useFocus useRole useClick useListNavigation useTypeahead useInnerOffset FloatingDelayGroup useDelayGroup useDelayGroupContext inner ElementProps FloatingEvents FloatingInteractionContext OpenChangeReason UseHoverProps HandleCloseFn SafePolygonOptions UseFocusProps UseRoleProps UseClickProps UseListNavigationProps UseTypeaheadProps UseInnerOffsetProps Delay'.split(
    ' '
  )
)

// Match removed names by their original entry. A binding with the same
// spelling on another route may still have a compatible destination.
const removedBindings = new Set([
  'animations-react-native#AnimatedText',
  'animations-react-native#AnimatedView',
  'animations-reanimated#CreateAnimationsOptions',
  'helpers-thestralui/ControlSymbol#CloseMark',
  'react-native-web-lite#requireNativeComponent',
  'react-native-web-lite/without-animated#requireNativeComponent',
  'roving-focus#createRovingFocusGroupScope',
])

function applicationEntry(specifier: string) {
  return /^thestralui(\/(web|native|unstyled))?$/.test(specifier)
}

function namedRoute(specifier: string, name: string, target: string): string | null {
  const component = specifier.slice('@thestralui/'.length)
  if (removedBindings.has(`${component}#${name}`)) return null
  if (
    name === 'ThestralUIBuildOptions' &&
    (applicationEntry(specifier) ||
      ['core', 'core/native', 'web', 'ui'].includes(component))
  )
    return '@thestralui/compiler/config'
  if (
    (name === 'Axis' || name === 'Box') &&
    (specifier === 'thestralui' || ['animate-presence', 'ui'].includes(component))
  )
    return null
  switch (component) {
    case 'stacks':
      return name === 'ResponsiveGrid' ? 'thestralui/grid' : target
    case 'dom':
      if (
        name.startsWith('StrictDOM') ||
        ['AriaRole', 'AutoComplete', 'InputType'].includes(name)
      )
        return '@thestralui/ui/styling/html/props'
      if (name.startsWith('NATIVE_') && name !== 'NATIVE_INPUT_TYPES')
        return '@thestralui/compiler/html/native-backing'
      return target
    case 'core/native':
    case 'core':
    case 'web':
      if (name === '_withNativeStyle' || name === '_withStableStyle')
        return 'thestralui/compiled'
      if (['createThestralUI', 'ThestralUICustomConfig', 'TypeOverride'].includes(name))
        return 'thestralui'
      if (
        component === 'core/native' &&
        /^(View|Text|isWeb|validStyles|styleProps(View|Text|All)|getSplitStyles)$/.test(
          name
        )
      )
        return 'thestralui/native'
      return 'thestralui/styling'
    case 'core/theme-update':
    case 'web/theme-update':
      return name === 'ThemeUpdate' || name === 'ThemeUpdateProps' ? 'thestralui' : target
    case 'core/internal-runtime':
    case 'web/internal-runtime':
      if (name === 'createCompiledThemeUpdateState') return target
      if (name === 'htmlTemplates' || name === 'setupHooks') return 'thestralui/styling'
      if (name === 'createThestralUI' || name === 'ThestralUIProvider')
        return 'thestralui'
      if (name === 'androidMediaSize')
        return '@thestralui/native/rendering/androidMediaSize'
      return null
    case 'animations-react-native':
      return name.startsWith('useAnimatedNumber') ? 'thestralui' : target
    case 'config/v5-subtle':
      return name === 'V5DefaultConfig' ? 'thestralui/presets/v5' : target
    case 'helpers-thestralui/ControlSymbol':
      return name === 'ControlSymbol' ? target : 'thestralui/glass/native'
    case 'element':
    case 'helpers-thestralui':
      return 'thestralui/unstyled'
    case 'normalize-css-color':
      return name === 'default' ? '@thestralui/core/color/normalize' : target
    case 'floating':
      return floatingInteractions.has(name) ? null : target
    case 'native':
      return /^(getWorklets|WorkletsAccessor|WorkletsState|isKeyboardControllerEnabled|(get|set)?KeyboardControllerState)$/.test(
        name
      )
        ? null
        : target
    case 'react-native-web-lite/navigation':
      return name === 'navigation' ? target : null
    default:
      return target
  }
}

export function migrateSource(
  path: string,
  source: string,
  options: Options = {},
  notice: Notice = () => {},
  targets: Targets = new Map()
): string {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  const diagnostics = (file as ts.SourceFile & { parseDiagnostics?: ts.Diagnostic[] })
    .parseDiagnostics
  if (diagnostics?.length) throw Error(path + ' has syntax errors. No files written.')
  const edits: Edit[] = []
  const installed = new Set<string>()
  function availableName(name: string) {
    while (new RegExp('\\b' + name + '\\b').test(source)) name += 'Adapter'
    return name
  }
  function visit(node: ts.Node): void {
    if (!ts.isStringLiteralLike(node)) return ts.forEachChild(node, visit)
    const old = node.text
    if (
      !old.startsWith('@thestralui/') &&
      old !== 'thestralui/native-test' &&
      !applicationEntry(old)
    )
      return
    if (!moduleLiteral(node)) return
    const parent = node.parent
    let target = destination(old, options.privateUI)
    if (
      ts.isModuleDeclaration(parent) &&
      /^@thestralui\/(web|core(?:\/native)?|ui|native)$/.test(old)
    ) {
      target = 'thestralui'
    }
    if (target === null) {
      record(targets, old, old)
      const line = file.getLineAndCharacterOfPosition(node.getStart()).line + 1
      notice(path + ':' + line + ' needs manual migration for ' + old)
      return
    }
    if (
      old === '@thestralui/normalize-css-color' &&
      ((ts.isImportDeclaration(parent) &&
        (parent.importClause?.name ||
          (parent.importClause?.namedBindings &&
            ts.isNamespaceImport(parent.importClause.namedBindings)))) ||
        ts.isCallExpression(parent))
    )
      target = '@thestralui/core/color/normalize'
    if (target === 'thestralui/animations/motion') {
      const clause = ts.isImportDeclaration(parent) ? parent.importClause : undefined
      const bindings = clause?.namedBindings
      const runtime =
        bindings &&
        !clause?.isTypeOnly &&
        (ts.isNamedImports(bindings)
          ? bindings.elements.some((item) => !item.isTypeOnly)
          : file.statements.some(
              (statement) =>
                statement !== parent && statement.getText().includes(bindings.name.text)
            ))
      if (runtime || ts.isCallExpression(parent)) {
        record(targets, old, '@thestralui/motion')
        if (!installed.has('setupMotion')) {
          if (
            runtime &&
            ts.isImportDeclaration(parent) &&
            /\.web\.[cm]?[jt]sx?$/.test(path)
          ) {
            const host = availableName('motionHost')
            const setup = availableName('setupMotion')
            const quote = node.getText()[0]
            const end = parent.getText().endsWith(';') ? ';' : ''
            const alias = setup === 'setupMotion' ? setup : 'setupMotion as ' + setup
            const start = parent.getStart()
            edits.push({
              start,
              end: start,
              text: [
                `import * as ${host} from ${quote}@thestralui/motion${quote}${end}`,
                `import { ${alias} } from ${quote}${target}${quote}${end}`,
                `${setup}(${host})${end}`,
                '',
              ].join('\n'),
            })
            notice(path + ' needs the motion peer in the web app')
          } else {
            notice(
              path +
                " needs setupMotion(motion) with import * as motion from '@thestralui/motion' in the web config, including SSR. Install the motion peer."
            )
          }
          installed.add('setupMotion')
        }
      }
    }
    const setup = registrations.get(old)
    if (
      setup &&
      !(
        ts.isImportDeclaration(parent) &&
        parent.importClause?.namedBindings &&
        ts.isNamedImports(parent.importClause.namedBindings) &&
        parent.importClause.namedBindings.elements.every((element) => {
          const name = (element.propertyName ?? element.name).text
          return (
            name === setup ||
            (setup === 'setupGestureHandler' &&
              (name === 'GestureHandlerConfig' || name === 'getGestureHandlerConfig'))
          )
        })
      )
    ) {
      const quote = node.getText()[0]
      if (ts.isImportDeclaration(parent) && !parent.importClause && !parent.attributes) {
        const end = parent.getText().endsWith(';') ? ';' : ''
        const local = availableName(setup)
        const binding = local === setup ? setup : setup + ' as ' + local
        const text = installed.has(setup)
          ? ''
          : 'import { ' +
            binding +
            ' } from ' +
            quote +
            target +
            quote +
            end +
            '\n' +
            local +
            '()' +
            end
        edits.push({ start: parent.getStart(), end: parent.end, text })
        installed.add(setup)
      } else if (
        ts.isCallExpression(parent) &&
        parent.expression.getText() === 'require' &&
        ts.isExpressionStatement(parent.parent)
      ) {
        edits.push({
          start: parent.getStart(),
          end: parent.end,
          text: 'require(' + quote + target + quote + ').' + setup + '()',
        })
      } else {
        record(targets, old, old)
        notice(path + ' needs an explicit call to ' + setup + ' from ' + target)
        return
      }
      record(targets, old, target)
      return
    }
    if (
      /^@thestralui\/((core|web)\/(theme-update|internal-runtime)|core\/native|helpers-thestralui\/ControlSymbol)$/.test(
        old
      ) &&
      ((ts.isImportDeclaration(parent) &&
        parent.importClause?.namedBindings &&
        ts.isNamespaceImport(parent.importClause.namedBindings)) ||
        (ts.isExportDeclaration(parent) &&
          (!parent.exportClause || ts.isNamespaceExport(parent.exportClause))) ||
        ts.isCallExpression(parent))
    ) {
      record(targets, old, old)
      notice(path + ' requires a manual split of ' + old)
      return
    }
    // A build-only type can add the compiler while the app keeps using other
    // subpaths of its existing runtime dependency.
    if (applicationEntry(old)) record(targets, old, old)
    else if (target === old) {
      record(targets, old, old)
      return
    }
    if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) {
      const importing = ts.isImportDeclaration(parent)
      const clause = importing ? parent.importClause?.namedBindings : parent.exportClause
      if (
        clause &&
        (ts.isNamedImports(clause) || ts.isNamedExports(clause)) &&
        clause.elements.length
      ) {
        const split = new Map<string, string[]>()
        const removed: string[] = []
        for (const element of clause.elements) {
          const imported = element.propertyName ?? element.name
          const route = namedRoute(old, imported.text, target)
          if (route === null) {
            removed.push(imported.text)
            continue
          }
          if (old === '@thestralui/next-theme' && imported.text === 'NextThemeProvider') {
            const text = element.propertyName
              ? 'ThemeProvider'
              : 'ThemeProvider as NextThemeProvider'
            edits.push({ start: imported.getStart(), end: imported.end, text })
            notice(
              path + ' needs review of the theme script and skipNextHead for this router'
            )
          }
          const group = split.get(route) ?? []
          group.push(element.getText())
          split.set(route, group)
        }
        if (removed.length) {
          // Preserve the declaration and dependency together for manual migration.
          record(targets, old, old)
          const line = file.getLineAndCharacterOfPosition(node.getStart()).line + 1
          notice(
            path +
              ':' +
              line +
              ' needs manual migration for ' +
              old +
              ' (' +
              removed.join(', ') +
              ')'
          )
          return
        }
        if (split.size > 1) {
          if (
            (importing && parent.importClause?.name) ||
            parent.attributes ||
            /\/\/|\/\*/.test(parent.getText())
          ) {
            record(targets, old, old)
            notice(path + ' requires a manual split of ' + old)
            return
          }
          const prefix = importing ? 'import' : 'export'
          const type = importing ? parent.importClause?.isTypeOnly : parent.isTypeOnly
          const quote = node.getText()[0]
          const end = parent.getText().endsWith(';') ? ';' : ''
          const lines = Array.from(split, ([route, bindings]) => {
            record(targets, old, route)
            return (
              prefix +
              (type ? ' type' : '') +
              ' { ' +
              bindings.join(', ') +
              ' } from ' +
              quote +
              route +
              quote +
              end
            )
          })
          edits.push({
            start: parent.getStart(),
            end: parent.end,
            text: lines.join('\n'),
          })
          return
        }
        target = [...split.keys()][0]
      }
    }
    record(targets, old, target)
    edits.push({ start: node.getStart() + 1, end: node.end - 1, text: target })
  }
  visit(file)
  for (const { start, end, text } of edits.reverse())
    source = source.slice(0, start) + text + source.slice(end)
  return source
}

function migrateManifest(
  source: string,
  targets: Targets,
  options: Options,
  notice: Notice
): string {
  const manifest = JSON.parse(source)
  let changed = false
  for (const key of [
    'dependencies',
    'devDependencies',
    'optionalDependencies',
    'peerDependencies',
    'peerDependenciesMeta',
  ]) {
    const deps = manifest[key]
    if (!deps) continue
    for (const old of Object.keys(deps)) {
      const route = destination(old, options.privateUI)
      if (!route) {
        notice('Review retired dependency ' + old)
        continue
      }
      const mapped = targets.get(old) ?? new Set([packageName(route)])
      if (mapped.size === 1 && mapped.has(old)) continue
      for (const name of mapped) {
        if (deps[name] !== undefined) continue
        const pin = deps[old]
        if (typeof pin === 'string' && /^(file|link|npm|portal):/.test(pin)) {
          notice('Rebind ' + name + ' to a new local artifact or npm alias in ' + key)
          continue
        }
        deps[name] = pin
        changed = true
      }
      if (!mapped.has(old) && [...mapped].every((name) => deps[name] !== undefined)) {
        delete deps[old]
        changed = true
      }
    }
  }
  if (!changed) return source
  const indent = source.match(/\n([\t ]+)"/)?.[1] ?? '  '
  return JSON.stringify(manifest, null, indent) + (source.endsWith('\n') ? '\n' : '')
}

export function migratePackages(directory: string, options: Options = {}): void {
  const root = resolve(directory)
  const changes = new Map<string, string>()
  const manifests = new Map<string, Targets>()
  const notices = new Set<string>()
  const ignore = new Set([
    'node_modules',
    'Pods',
    'dist',
    'build',
    'coverage',
    'vendor',
    'target',
  ])
  function search(dir: string, inherited: Targets): void {
    const entries = readdirSync(dir, { withFileTypes: true })
    const targets: Targets = entries.some((e) => e.name === 'package.json' && e.isFile())
      ? new Map()
      : inherited
    if (targets !== inherited) manifests.set(join(dir, 'package.json'), targets)
    for (const entry of entries) {
      if (entry.name.startsWith('.') || ignore.has(entry.name)) continue
      const path = join(dir, entry.name)
      if (entry.isDirectory()) search(path, targets)
      if (!entry.isFile() || !/\.[cm]?[jt]sx?$/.test(path)) continue
      const source = readFileSync(path, 'utf8')
      if (
        !source.includes('@thestralui/') &&
        !source.includes('thestralui/native-test') &&
        !source.includes('ThestralUIBuildOptions') &&
        !(source.includes('thestralui') && /\b(Axis|Box)\b/.test(source))
      )
        continue
      const next = migrateSource(
        relative(root, path),
        source,
        options,
        (n) => notices.add(n),
        targets
      )
      if (next !== source) changes.set(path, next)
    }
  }
  search(root, new Map())
  for (const [path, targets] of manifests) {
    const source = readFileSync(path, 'utf8')
    const next = migrateManifest(source, targets, options, (n) =>
      notices.add(relative(root, path) + ': ' + n)
    )
    if (next !== source) changes.set(path, next)
  }
  for (const [path, text] of changes) {
    console.info((options.write ? 'Updating ' : 'Would update ') + relative(root, path))
    if (options.write) writeFileSync(path, text)
  }
  for (const message of notices) console.warn(message)
  console.info(changes.size + ' file(s), ' + notices.size + ' item(s) to review.')
}
