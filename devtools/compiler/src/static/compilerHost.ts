import {
  resolveTransition,
  toCSSTransition,
} from '@thestralui/core/motion/resolveTransition'
import {
  NATIVE_BACKING,
  NATIVE_BLOCK_DEFAULTS,
  NATIVE_ELEMENT_DEFAULTS,
  NATIVE_FLEX_DEFAULTS,
  NATIVE_PRIMITIVE_MODULE,
} from '../html/nativeBacking'
import {
  collectLeaves,
  zeroRuleMessage,
  zeroThemeBoundaryMessage,
  type CompilerLoweringHost,
  type CompilerTarget,
  type DynamicEvaluation,
  type LoweringCandidateInput,
  type LoweringCandidateResult,
  type LoweringComponent,
  type MaterializedElement,
  type MaterializedStyledDefinition,
  type SourceEdit,
} from '../index'
import {
  StyleObjectIdentifier,
  StyleObjectProperty,
  StyleObjectRules,
  StyleObjectValue,
  stylePropsAll,
  stylePropsInput,
  stylePropsText,
  validStyles as validStylesView,
  needsDefaultAndroidTypeface,
  isValidStyleKey,
  type AnimationDriver,
  type StaticConfig,
  type ThestralUIInternalConfig,
} from 'thestralui/styling'
import {
  ATTRIBUTES,
  EVENTS,
  NATIVE_INPUT_TYPES,
  TAGS,
  TAG_WEB_DEFAULTS,
  type TagName,
} from '@thestralui/core/html'
import {
  createModifierRegistry,
  parseTransition,
  parseValue,
} from '@thestralui/core/style-grammar/tooling'

import type { LoadedComponents } from './node/bundleConfig'
import { developmentDebugInstrumentation } from './codegen/debug'
import {
  compiledPropsEdits,
  jsxPropsEdits,
  isSerializableStyle,
  replaceTag,
  unusedIdentifier,
} from './codegen/props'
import { createStyleExtractor } from './css-output/artifacts'
import { emitCss, jsxClassName, objectClassName } from './css-output/emit'
import { cssOwnersConflict } from './css-output/ownership'
import { planDynamicStyles } from './css-output/plan'
import {
  bailout,
  canFlatten,
  readCandidateProps,
  staticObject,
  type DynamicStyleEntry,
} from './decisions/candidate'
import { classifyHostProps } from './decisions/hostProps'
import { nativeExpressions } from './native-output/branches'
import { emitNativeDom } from './native-output/dom'
import { emitNativeHost } from './native-output/host'
import {
  collapseNativeShorthands,
  createCornerCheck,
  measuredCornerReason,
  mergeNativeTextMetrics,
  nativeTextMetrics,
  type NativeTextMetrics,
} from './native-output/styles'
import { isClauseObject } from './helpers/isClauseObject'
import { requireThestralUICore } from './helpers/requireThestralUICore'

export interface CompilerComponentModule {
  moduleName: string
  resolvedId: string
}

/**
 * The components lowering can resolve, keyed the way element provenance names
 * them. The frontend owns one per compile and grows it as it discovers component
 * modules outside the configured `components` list.
 */
export interface CompilerComponentRegistry {
  /** host-resolved module id -> the module name its components register under */
  modulesById: Map<string, string>
  componentsByModule: Map<string, LoadedComponents>
}

export function createComponentRegistry(
  components: readonly LoadedComponents[],
  componentModules: readonly CompilerComponentModule[]
): CompilerComponentRegistry {
  return {
    modulesById: new Map(
      componentModules.map((module) => [module.resolvedId, module.moduleName])
    ),
    componentsByModule: new Map(
      components.map((component) => [component.moduleName, component])
    ),
  }
}

export interface ThestralUICompilerHostOptions {
  target: CompilerTarget
  thestraluiConfig: ThestralUIInternalConfig
  components: LoadedComponents[]
  componentModules: CompilerComponentModule[]
  /** shared with the frontend so discovery during `prepare` is visible to this host */
  registry?: CompilerComponentRegistry
  /** Keep elements with dynamic style props fully on the runtime path. */
  disablePartialExtraction?: boolean
  /** emit native theme-token mappings for the native style engine */
  experimentalNativeFastPath?: boolean
  /**
   * Zero-runtime mode. The diagnostics stay the same shape; what changes is that
   * a spread the compiler cannot prove style-free is rejected instead of merged,
   * and the sites whose rule differs from their code's default say so.
   */
  zeroRuntime?: boolean
}

interface ThestralUILoweringComponent extends LoweringComponent {
  staticConfig: StaticConfig
  displayName?: string
  partialRuntimeSafe: boolean
  domTag?: TagName
}

const DOM_FRONTENDS = new Set([
  'thestralui',
  'thestralui/dom',
  'thestralui/styling',
  'thestralui/tailwind',
])

const componentState = {
  focus: false,
  focusVisible: false,
  focusWithin: false,
  hover: false,
  unmounted: true,
  press: false,
  pressIn: false,
  disabled: false,
} as const

const flatClausePattern = /(?:^|\s)@?[A-Za-z][A-Za-z0-9-]*(?:\/[A-Za-z0-9_-]+)?:/
const nativeInheritedKeywordPattern = /(?:^|:)(?:inherit|unset)(?=\s|$)/
const nativeInitialKeywordPattern = /(?:^|:)initial(?=\s|$)/
const nativeRuntimeOnlyStyleProperties = new Set(['textIndent'])

function componentKey(resolvedId: string, exportName: string): string {
  return `${resolvedId}#${exportName}`
}

const extractedStyleArtifacts = createStyleExtractor(
  StyleObjectIdentifier,
  StyleObjectRules
)

const compilerStyleProps = new Set([
  'className',
  'style',
  'group',
  'transition',
  'animation',
  'animatePresence',
  'animatedBy',
  'fontFamily',
  'render',
])

const runtimeAnimationProps = new Set([
  'transition',
  'animation',
  'animatePresence',
  'animatedBy',
])

/**
 * DOM attributes whose react native spelling is a style key, so they lower into
 * the style rather than onto the host: `dir` is the text style
 * `writingDirection`. An attribute already named like its style key needs no
 * entry, because the split recognizes it by name. The runtime reaches the same
 * place for free: its frame classifies the renamed prop against validStyles.
 */
const DOM_STYLE_ATTRIBUTES = new Map(
  Object.entries(ATTRIBUTES)
    .filter(
      ([name, row]) =>
        row.native !== 'none' &&
        row.nativeProp &&
        row.nativeProp !== name &&
        row.nativeProp in stylePropsText
    )
    .map(([name, row]) => [name, row.nativeProp as string])
)

// A configured system family and a literal "System" can coincide on the build host.
// Keep them distinct while comparing branches, then select the former on the device.
const nativeSystemFont = Object.freeze({ nativeSystemFont: true })

function serializeNativeStyle(style: unknown): string {
  if (!staticObject(style) || style.fontFamily !== nativeSystemFont)
    return JSON.stringify(style)
  const androidFamily = needsDefaultAndroidTypeface('sans-serif', style.fontWeight)
    ? 'undefined'
    : "'sans-serif'"
  const fields = Object.entries(style)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => {
      const source =
        value === nativeSystemFont
          ? `(require('react-native').Platform.OS === 'android' ? ${androidFamily} : 'System')`
          : JSON.stringify(value)
      return `${JSON.stringify(key)}:${source}`
    })
  return `{${fields.join(',')}}`
}

function hasChildThatMayRenderReactNode(element: MaterializedElement): boolean {
  return element.entries.some((entry) => {
    if (entry.kind !== 'child' || entry.value.kind === 'empty') return false
    if (entry.value.kind === 'element') return true
    if (entry.value.kind === 'bailout') return entry.value.dynamic === null
    if (entry.value.kind === 'conditional') {
      return collectLeaves(entry.value.tree).some(
        ({ value }) =>
          value === undefined || (value !== null && typeof value === 'object')
      )
    }
    if (entry.value.kind !== 'static') return true
    return entry.value.value !== null && typeof entry.value.value === 'object'
  })
}

type DOMPropEntry = Extract<MaterializedElement['entries'][number], { kind: 'prop' }>

function entrySource(input: LoweringCandidateInput, entry: DOMPropEntry): string {
  return entry.value.kind === 'static'
    ? JSON.stringify(entry.value.value)
    : input.source.slice(entry.value.span.start, entry.value.span.end)
}

function renamedPropEdit(
  input: LoweringCandidateInput,
  entry: DOMPropEntry,
  name: string
): SourceEdit | null {
  if (entry.name === name) return null
  const content = input.source.slice(entry.span.start, entry.span.end)
  const offset = content.indexOf(entry.name)
  if (offset === -1) return null
  const quoted = content[offset - 1] === '"' || content[offset - 1] === "'"
  return {
    start: entry.span.start + offset,
    end: entry.span.start + offset + entry.name.length,
    content: input.element.form === 'jsx' || quoted ? name : JSON.stringify(name),
    origin: entry.span,
  }
}

function nativeDOMProps(input: LoweringCandidateInput, tag: TagName) {
  const consumed: DOMPropEntry[] = []
  const edits: SourceEdit[] = []
  const additions: [string, string][] = []
  const nested = new Map<string, [string, string][]>()
  const entries = input.element.entries.filter(
    (entry): entry is DOMPropEntry => entry.kind === 'prop'
  )
  const names = new Set(entries.map((entry) => entry.name))
  if (names.has('ref') || tag === 'br') additions.push(['__tag', JSON.stringify(tag)])
  if (TAGS[tag].backing === 'text' || TAGS[tag].backing === 'textinput') {
    additions.push(['__inherit', 'true'])
  }
  const add = (name: string, value: string) => additions.push([name, value])
  const consume = (entry: DOMPropEntry) => consumed.push(entry)

  for (const entry of entries) {
    const value = entrySource(input, entry)
    const attribute =
      (entry.name in ATTRIBUTES ? ATTRIBUTES[entry.name] : undefined) ??
      (entry.name.startsWith('data-') ? ATTRIBUTES['data-*'] : undefined)
    const event = entry.name in EVENTS ? EVENTS[entry.name] : undefined
    if (event) {
      if (event.native === 'none') {
        return {
          consumed,
          edits,
          additions,
          diagnostic: `${entry.name} has no native DOM event equivalent`,
          diagnosticSpan: entry.span,
        }
      }
      if (entry.name === 'onKeyDown' && tag !== 'input' && tag !== 'textarea') {
        return {
          consumed,
          edits,
          additions,
          diagnostic: `onKeyDown requires a native text-entry control`,
          diagnosticSpan: entry.span,
        }
      }
      // These payloads are adapted by the hookless DOM primitives.
      if (
        ['onClick', 'onLoad', 'onError', 'onChange', 'onInput', 'onKeyDown'].includes(
          entry.name
        )
      ) {
        continue
      }
      if (event.nativeProp) {
        const edit = renamedPropEdit(input, entry, event.nativeProp)
        if (edit) edits.push(edit)
      }
      continue
    }
    if (!attribute || attribute.native === 'none' || entry.name === 'style') continue

    if (DOM_STYLE_ATTRIBUTES.has(entry.name)) {
      // the style resolution above already read it under its style key
      if (entry.value.kind !== 'static') {
        return {
          consumed,
          edits,
          additions,
          diagnostic: `html.${tag} ${entry.name} must be statically known for native lowering`,
          diagnosticSpan: entry.span,
        }
      }
      consume(entry)
      continue
    }
    if (entry.name === 'hidden') {
      if (entry.value.kind !== 'static') {
        return {
          consumed,
          edits,
          additions,
          diagnostic: `html.${tag} hidden must be statically known for native lowering`,
          diagnosticSpan: entry.span,
        }
      }
      consume(entry)
      continue
    }
    if (entry.name === 'tabIndex') {
      consume(entry)
      add('focusable', `((${value}) ?? -1) >= 0`)
      continue
    }
    if (entry.name === 'readOnly') {
      consume(entry)
      add('editable', `!(${value})`)
      continue
    }
    if (entry.name === 'disabled') {
      consume(entry)
      add('disabled', value)
      add('focusable', `!(${value})`)
      if (tag === 'input' || tag === 'textarea') add('editable', `!(${value})`)
      const state = nested.get('accessibilityState') ?? []
      state.push(['disabled', value])
      nested.set('accessibilityState', state)
      continue
    }
    if (entry.name === 'type') {
      consume(entry)
      if (tag === 'input' && entry.value.kind !== 'static') {
        return {
          consumed,
          edits,
          additions,
          diagnostic: `html.input type must be statically known for native lowering`,
          diagnosticSpan: entry.span,
        }
      }
      if (tag === 'input' && entry.value.kind === 'static') {
        const type = entry.value.value
        if (type === 'password') add('secureTextEntry', 'true')
        else if (
          typeof type === 'string' &&
          type !== 'text' &&
          NATIVE_INPUT_TYPES.includes(type)
        ) {
          if (!names.has('inputMode')) {
            add('inputMode', JSON.stringify(type === 'number' ? 'numeric' : type))
          }
        }
      }
      continue
    }
    if (entry.name === 'aria-hidden') {
      consume(entry)
      add('accessibilityElementsHidden', value)
      add('importantForAccessibility', `(${value}) ? "no-hide-descendants" : "auto"`)
      continue
    }
    if (entry.name === 'aria-live') {
      consume(entry)
      add(
        'accessibilityLiveRegion',
        entry.value.kind === 'static' && entry.value.value === 'off' ? '"none"' : value
      )
      continue
    }
    const nativeProp = attribute.nativeProp
    if (!nativeProp) continue
    if (nativeProp.includes('.')) {
      consume(entry)
      const [parent, child] = nativeProp.split('.') as [string, string]
      const values = nested.get(parent) ?? []
      values.push([child, value])
      nested.set(parent, values)
      continue
    }
    const edit = renamedPropEdit(input, entry, nativeProp)
    if (edit) edits.push(edit)
  }

  for (const [name, values] of nested) {
    add(name, `{ ${values.map(([key, value]) => `${key}: ${value}`).join(', ')} }`)
  }
  if (!names.has('role') && TAGS[tag].role) add('role', JSON.stringify(TAGS[tag].role))
  if (tag === 'textarea') add('multiline', 'true')
  return { consumed, edits, additions }
}

function webDOMProps(input: LoweringCandidateInput, tag: TagName) {
  const edits: SourceEdit[] = []
  const additions: [string, string][] = []
  const entries = input.element.entries.filter(
    (entry): entry is DOMPropEntry => entry.kind === 'prop'
  )
  const names = new Set(entries.map((entry) => entry.name))
  for (const entry of entries) {
    if (entry.name === 'for') {
      const edit = renamedPropEdit(input, entry, 'htmlFor')
      if (edit) edits.push(edit)
    }
    if (
      entry.name === 'role' &&
      entry.value.kind === 'static' &&
      entry.value.value === 'none'
    ) {
      edits.push({
        start: entry.value.span.start,
        end: entry.value.span.end,
        content: JSON.stringify('presentation'),
        origin: entry.value.span,
      })
    }
  }
  if (tag === 'button' && !names.has('type')) additions.push(['type', '"button"'])
  if ((tag === 'input' || tag === 'textarea') && !names.has('dir')) {
    additions.push(['dir', '"auto"'])
  }
  return { edits, additions }
}

export function createThestralUICompilerHost(
  options: ThestralUICompilerHostOptions
): CompilerLoweringHost {
  const platform = options.target === 'native' ? 'native' : 'web'
  const core = requireThestralUICore(platform) as any
  const compilerVariantStyleResolver = core.styled(core.View, {}).staticConfig
    .variantStyleResolver
  const firstThemeName = Object.keys(options.thestraluiConfig.themes ?? {})[0] ?? ''
  const firstTheme = options.thestraluiConfig.themes?.[firstThemeName] ?? {}
  const theme = firstTheme
  const modifierRegistry = createModifierRegistry({
    mediaNames: options.thestraluiConfig.media ?? {},
    themeNames: options.thestraluiConfig.themes ?? {},
  }).registry
  // the structured twin of flatClausePattern: a flat conditional object names a
  // `default` or opens with a resolvable modifier chain, matching the runtime's
  // first-key discrimination; a structured leaf (shadowOffset) matches neither
  const isClauseObjectValue = (value: unknown): boolean =>
    staticObject(value) && isClauseObject(value, modifierRegistry)
  // A native bundle knows one thing about its platform: it is not web. So a
  // `web:` clause can never match there and a bare `native:` clause always
  // does, which makes a value built only from those two resolvable at compile
  // time. Every other modifier is live at render: media and container queries
  // measure, theme and group clauses read context, state and lifecycle clauses
  // track the component, and the device platforms (ios, android, tv) are not
  // known until the bundle runs. One of those anywhere in the value keeps the
  // whole element on the runtime path.
  const platformModifiersRegistered =
    modifierRegistry.get('web') === 'platform' &&
    modifierRegistry.get('native') === 'platform'
  const nativeClauseValue = (
    value: unknown
  ): 'live' | { payload: unknown; matched: boolean } | null => {
    if (typeof value !== 'string' || !flatClausePattern.test(value)) {
      return isClauseObjectValue(value) ? 'live' : null
    }
    if (!platformModifiersRegistered) return 'live'
    const parsed = parseValue(value, modifierRegistry)
    if (!parsed.ok || parsed.value.clauses.length === 0) return 'live'
    let payload: unknown = parsed.value.base
    let matched = parsed.value.base !== null
    for (const clause of parsed.value.clauses) {
      // a chain containing `web` is dead here whatever else it names
      if (clause.modifiers.includes('web')) continue
      if (clause.modifiers.length !== 1 || clause.modifiers[0] !== 'native') return 'live'
      // platform clauses all rank the same, so a later one wins and any of them
      // beats the unconditional base
      payload = clause.payload
      matched = true
    }
    return { payload, matched }
  }
  const configuredAnimationDriver = options.thestraluiConfig.animations as
    | AnimationDriver
    | undefined
  const configuredCssAnimationDriver =
    platform === 'web' &&
    configuredAnimationDriver?.outputStyle === 'css' &&
    !options.thestraluiConfig.animationDrivers
      ? configuredAnimationDriver
      : null
  const nativeTextMetricsByElement = new WeakMap<MaterializedElement, NativeTextMetrics>()
  const resolveStaticCssTransition = (
    value: unknown,
    transitionPresets: Record<string, unknown>
  ): string | null => {
    if (platform !== 'web' || typeof value !== 'string') return null
    const transitionPresetNames = new Set(Object.keys(transitionPresets))
    const program = parseValue(value, modifierRegistry)
    if (!program.ok) return null
    const resolvedPayloads: string[] = []
    const payloads = [
      program.value.base,
      ...program.value.clauses.map((clause) => clause.payload),
    ].filter((payload): payload is string => payload !== null)
    if (payloads.length === 0) return null
    for (const payload of payloads) {
      const transition = parseTransition(payload, transitionPresetNames)
      if (!transition.ok) return null
      if (transition.value.kind === 'global') {
        resolvedPayloads.push(payload)
        continue
      }
      // the runtime's own resolver, so a preset lowers to exactly the css the
      // css driver would have emitted. a preset of any shape works, springs
      // included: they become a `linear()` easing here rather than forcing the
      // element onto the runtime path.
      const resolved = resolveTransition(payload, { animations: transitionPresets })
      if (resolved.diagnostics.length > 0) return null
      if (!resolved.fused) {
        resolvedPayloads.push(payload)
        continue
      }
      const css = toCSSTransition(resolved)
      if (css === undefined) return null
      resolvedPayloads.push(css)
    }
    let payloadIndex = 0
    const resolved: string[] = []
    if (program.value.base !== null) {
      resolved.push(resolvedPayloads[payloadIndex++]!)
    }
    for (const clause of program.value.clauses) {
      resolved.push(`${clause.modifiers.join(':')}:${resolvedPayloads[payloadIndex++]!}`)
    }
    return resolved.join(' ')
  }
  const { modulesById, componentsByModule } =
    options.registry ??
    createComponentRegistry(options.components, options.componentModules)

  // A component's import provenance chose its authoring syntax, and the frontend
  // descriptor frozen onto its static config is the only thing that knows how to
  // resolve that syntax's static input (a class-string base, string variants) into
  // styles. Regular ThestralUI components carry no descriptor
  // because their static config is already the renderer's input shape. The compiler
  // must never import a frontend package: `@thestralui/vite-plugin/tailwind` already depends on
  // the static compiler, so reaching the other way would be a cycle.
  //
  // An evaluated component may come from another core module instance (an esm
  // import beside this host's cjs require) whose settings were never configured,
  // so its variant resolver is rebound to this host's core. The copy leaves the
  // component's own config untouched for the runtime that renders it.
  const normalizedStyleConfigs = new WeakMap<StaticConfig, any>()
  const hostStaticConfigs = new WeakMap<StaticConfig, StaticConfig>()
  const normalizeStaticConfig = (staticConfig: StaticConfig): StaticConfig => {
    const cached = hostStaticConfigs.get(staticConfig)
    if (cached) return cached
    const result = {
      ...staticConfig,
      variantStyleResolver: compilerVariantStyleResolver,
    } as StaticConfig
    if (staticConfig.styleFrontend) {
      const normalized = core.getStyleStaticConfig(result, options.thestraluiConfig)
      Object.assign(result, {
        baseStyle: normalized.baseStyle,
        defaultProps: normalized.defaultProps,
        variants: normalized.variants,
        passthroughClassName: normalized.passthroughClassName,
      })
      normalizedStyleConfigs.set(result, normalized)
    }
    hostStaticConfigs.set(staticConfig, result)
    return result
  }

  const directStaticConfig = (
    element: MaterializedElement
  ): { key: string; staticConfig: StaticConfig; displayName?: string } | null => {
    const identity = element.component.provenance
    if (!identity) return null
    const moduleName = modulesById.get(identity.resolvedId)
    const component = moduleName ? componentsByModule.get(moduleName) : undefined
    const info = component?.nameToInfo[identity.importedName]
    // Discovery is opportunistic. A runtime-only wrapper from an unconfigured
    // module is not a lowering candidate. Keep the complete registry for
    // configured components and the diagnostics required by zero-runtime mode.
    if (
      info &&
      !options.zeroRuntime &&
      !canFlatten(info.staticConfig, platform) &&
      !options.componentModules.some(
        (module) => module.resolvedId === identity.resolvedId
      )
    )
      return null

    return info
      ? {
          key: componentKey(identity.resolvedId, identity.importedName),
          staticConfig: normalizeStaticConfig(info.staticConfig),
          displayName: info.displayName,
        }
      : null
  }

  const domStaticConfig = (
    element: MaterializedElement
  ): {
    key: string
    staticConfig: StaticConfig
    displayName: string
    tag: TagName
  } | null => {
    const identity = element.component.provenance
    const tag = element.component.name as TagName
    if (
      identity?.importedName !== 'html' ||
      !DOM_FRONTENDS.has(identity.specifier) ||
      !(tag in TAGS)
    ) {
      return null
    }
    const row = TAGS[tag]
    const textLike = row.backing === 'text' || row.backing === 'textinput'
    const moduleName = modulesById.get(identity.resolvedId)
    const frontend = moduleName
      ? componentsByModule.get(moduleName)?.nameToInfo[textLike ? 'Text' : 'View']
          ?.staticConfig.styleFrontend
      : undefined
    const base = (textLike ? core.Text : core.View)?.staticConfig as
      | StaticConfig
      | undefined
    if (!base) return null
    // Web keeps only the semantic defaults as atomic defaults. Undoing the
    // browser stylesheet is the `:where(.is_DOM)` host reset, and the
    // extracted className below keeps the runtime base so compiled hosts
    // carry `is_DOM` for it to match.
    const platformDefaults =
      platform === 'web'
        ? {
            ...row.defaults,
            ...TAG_WEB_DEFAULTS[tag],
          }
        : {
            ...NATIVE_ELEMENT_DEFAULTS,
            ...(row.display === 'block' ? NATIVE_BLOCK_DEFAULTS : null),
            ...row.defaults,
            ...row.nativeDefaults,
          }
    return {
      key: componentKey(identity.resolvedId, `html.${tag}`),
      tag,
      displayName: tag,
      staticConfig: normalizeStaticConfig({
        ...base,
        styleFrontend: frontend,
        isDOM: true,
        isInput: row.backing === 'textinput',
        // CSS text properties may be authored on any element and inherited by
        // descendant text, including from a View-backed tag on native.
        validStyles: {
          ...validStylesView,
          ...(row.backing === 'textinput' ? stylePropsInput : stylePropsText),
        },
        defaultProps: {
          ...base.defaultProps,
          ...platformDefaults,
        },
      }),
    }
  }

  const styledStaticConfig = (
    definition: MaterializedStyledDefinition | null
  ): {
    key: string
    staticConfig: StaticConfig
    displayName?: string
    tag?: TagName
  } | null => {
    if (!definition || definition.options.kind !== 'static') return null
    const staticConfig = definition.staticConfig
    if (
      staticConfig &&
      (staticConfig.kind !== 'static' || !staticObject(staticConfig.value))
    ) {
      return null
    }
    const baseElement: MaterializedElement = {
      kind: 'element',
      form: 'jsx',
      id: definition.id,
      span: definition.span,
      propsSpan: null,
      component: definition.base,
      complete: true,
      entries: [],
      bailouts: [],
    }
    const domBase = domStaticConfig(baseElement)
    const base = domBase ?? directStaticConfig(baseElement)
    if (!base || !staticObject(definition.options.value)) return null
    const {
      variants,
      defaultVariants,
      displayName,
      context,
      contextProps,
      ...defaultProps
    } = definition.options.value as Record<string, any>
    const baseClassName =
      definition.baseClassName?.kind === 'static' &&
      typeof definition.baseClassName.value === 'string'
        ? definition.baseClassName.value
        : undefined
    const localStaticConfig = {
      ...base.staticConfig,
      ...(staticConfig?.value as Record<string, unknown> | undefined),
      variants: {
        ...base.staticConfig.variants,
        ...(variants as object | undefined),
      },
      defaultProps: {
        ...base.staticConfig.defaultProps,
        ...defaultProps,
        ...(defaultVariants as object | undefined),
      },
      defaultVariants,
      baseClassName: [base.staticConfig.baseClassName, baseClassName]
        .filter(Boolean)
        .join(' '),
      context: context ?? base.staticConfig.context,
      contextProps: context
        ? contextProps
        : (contextProps ?? base.staticConfig.contextProps),
    }
    return {
      key: componentKey(definition.id, definition.name),
      displayName: displayName || base.displayName,
      staticConfig: normalizeStaticConfig(localStaticConfig),
      tag: domBase?.tag,
    }
  }

  const resolve = (
    element: MaterializedElement,
    styledDefinition: MaterializedStyledDefinition | null
  ): ThestralUILoweringComponent | null => {
    const dom = domStaticConfig(element)
    // a config the host evaluated is the component's real static config. The
    // one derived from a visible `styled()` literal only stands in for
    // definitions nothing evaluated, such as the app's own
    const resolved =
      dom ?? directStaticConfig(element) ?? styledStaticConfig(styledDefinition)
    if (!resolved) return null
    const domTag = dom?.tag ?? (resolved as { tag?: TagName }).tag
    const defaultProps = resolved.staticConfig.defaultProps ?? {}
    return {
      key: resolved.key,
      canFlatten: canFlatten(resolved.staticConfig, platform),
      staticConfig: resolved.staticConfig,
      displayName: resolved.displayName,
      ...(domTag && { domTag }),
      // retaining the component also retains these runtime style sources.
      // splitting their output into equal-specificity atomic classes would
      // make stylesheet insertion order decide the winner.
      partialRuntimeSafe:
        !dom &&
        !styledDefinition &&
        Object.keys(defaultProps).length === 0 &&
        !resolved.staticConfig.defaultVariants &&
        !resolved.staticConfig.baseClassName &&
        !resolved.staticConfig.baseStyle,
    }
  }

  const isStyleProp = (name: string, component: LoweringComponent): boolean => {
    const staticConfig = component.staticConfig as StaticConfig
    return (
      compilerStyleProps.has(name) ||
      name in (options.thestraluiConfig.shorthands ?? {}) ||
      !!staticConfig.validStyles?.[name] ||
      !!staticConfig.variants?.[name]
    )
  }

  // props the compiler can never pre-resolve per-branch: they carry runtime
  // semantics beyond style resolution. Everything else that isStyleProp admits
  // — including fontFamily and variants — is safe for conditional lowering,
  // because each branch runs the full resolveSplitStyles pipeline
  const runtimeOnlyStyleProps = new Set([
    'className',
    'style',
    'group',
    'transition',
    'animation',
    'animatePresence',
    'animatedBy',
    'render',
  ])
  // a frontend's className is its style input: each value it can take
  // resolves through the same pipeline as a static class string
  const isFrontendClassName = (name: string, component: LoweringComponent): boolean =>
    name === 'className' && !!(component.staticConfig as StaticConfig).styleFrontend
  const canLowerConditionalStyleProp = (
    name: string,
    component: LoweringComponent
  ): boolean =>
    isStyleProp(name, component) &&
    (!runtimeOnlyStyleProps.has(name) || isFrontendClassName(name, component))
  // the finite class strings a frontend className takes at runtime (a template
  // over a static array with a dynamic index, a static array member). each one
  // lowers like a conditional branch, selected by the runtime string
  const frontendClassDomain = (
    entry: MaterializedElement['entries'][number],
    component: LoweringComponent
  ): string[] | null => {
    if (
      entry.kind !== 'prop' ||
      entry.value.kind !== 'bailout' ||
      !isFrontendClassName(entry.name, component)
    ) {
      return null
    }
    const dynamic = entry.value.dynamic
    if (dynamic?.type !== 'string' || !dynamic.values?.length) return null
    return dynamic.values.map(String)
  }
  // an opaque native value the compiler can still lower: a finite domain
  // (a static array member, a template over one) resolves each value like a
  // conditional branch and selects it by the runtime value; an unbounded
  // number passes straight into the style key once probing proves the prop
  // maps numbers to that one key unchanged
  const nativeDynamicShape = (
    name: string,
    component: LoweringComponent,
    dynamic: DynamicEvaluation | null | undefined
  ): 'domain' | 'number' | null => {
    if (!dynamic || !canLowerConditionalStyleProp(name, component)) return null
    if (dynamic.values?.length) return 'domain'
    if (dynamic.type === 'number' && directStyleName(name, component)) return 'number'
    return null
  }
  // an entry that lowers per branch as classes on web
  const conditionalClassEntry = (
    entry: DynamicStyleEntry,
    component: LoweringComponent
  ): boolean =>
    (entry.value.kind === 'conditional' &&
      canLowerConditionalStyleProp(entry.name, component)) ||
    frontendClassDomain(entry, component) !== null

  const expandStyleShorthand = (name: string): string =>
    (options.thestraluiConfig.shorthands as Partial<Record<string, string>>)?.[name] ??
    name

  const isInvalidHostStyleProp = (
    name: string,
    component: LoweringComponent
  ): boolean => {
    const expanded = expandStyleShorthand(name)
    const staticConfig = component.staticConfig as StaticConfig
    // Native Text consumes these as host props in getSplitStyles before style
    // validation. Its view style vocabulary deliberately omits them.
    if (
      platform === 'native' &&
      staticConfig.isText &&
      (expanded === 'textOverflow' ||
        expanded === 'userSelect' ||
        expanded === 'numberOfLines')
    )
      return false
    // explicit variants and inline props retain their component owners.
    if (staticConfig.inlineProps?.has(name) || staticConfig.variants?.[name]) return false
    const validStyles =
      staticConfig.validStyles ||
      (staticConfig.isInput
        ? stylePropsInput
        : staticConfig.isText
          ? stylePropsText
          : validStylesView)
    return expanded in stylePropsAll && !isValidStyleKey(expanded, validStyles)
  }

  const directStyleName = (name: string, component: LoweringComponent): string | null => {
    if (compilerStyleProps.has(name) || name === 'style') {
      return null
    }
    const staticConfig = component.staticConfig as StaticConfig
    if (staticConfig.variants?.[name]) return null
    const expanded = expandStyleShorthand(name)
    return staticConfig.validStyles?.[expanded] ? expanded : null
  }

  let nativeConfig: ThestralUIInternalConfig | undefined
  const resolveSplitStyles = (
    props: Record<string, unknown>,
    staticConfig: StaticConfig,
    animationDriver?: AnimationDriver | null,
    displayName?: string
  ) => {
    // Another project can load its platform config while this project awaits
    // source files. Bind the owning config only for this synchronous split.
    const runtime = (
      globalThis as Record<
        symbol,
        { config?: ThestralUIInternalConfig; evaluationConfig?: ThestralUIInternalConfig }
      >
    )[Symbol.for('thestralui.runtime')]
    const previousConfig = runtime.config
    const previousEvaluationConfig = runtime.evaluationConfig
    const previousStatic = process.env.IS_STATIC
    const previousTarget = process.env.THESTRALUI_TARGET
    if (platform === 'native') {
      process.env.IS_STATIC = 'is_static'
    } else {
      delete process.env.IS_STATIC
    }
    process.env.THESTRALUI_TARGET = platform
    try {
      if (platform === 'native' && !nativeConfig) {
        // A web-loaded project carries web token resolvers in its grammar
        // revision. Prepare the native revision on a copy for this host only.
        const copy = Object.defineProperties(
          {},
          Object.getOwnPropertyDescriptors(options.thestraluiConfig)
        ) as ThestralUIInternalConfig
        core.setConfig(copy)
        nativeConfig = copy
      }
      runtime.config = nativeConfig ?? options.thestraluiConfig
      const split = core.getSplitStyles(
        props,
        staticConfig,
        theme,
        firstThemeName,
        componentState,
        {
          isStatic: true,
          resolveValues: platform === 'native' ? 'except-theme' : 'variable',
          noClass: platform === 'native',
          isAnimated: false,
          displayName,
        },
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        animationDriver,
        normalizedStyleConfigs.get(staticConfig)
      )
      // Native insets belong to the mounted provider. A build-time zero
      // cannot replace an inset, even inside a variant or a conditional arm.
      if (platform === 'native' && split?.usesSafeArea) return null
      if (split?.nativeSystemFont) {
        split.viewProps.style = { ...split.viewProps.style, fontFamily: nativeSystemFont }
      }
      return split
    } finally {
      if (previousConfig === undefined) delete runtime.config
      else runtime.config = previousConfig
      if (previousEvaluationConfig === undefined) delete runtime.evaluationConfig
      else runtime.evaluationConfig = previousEvaluationConfig
      if (previousStatic === undefined) delete process.env.IS_STATIC
      else process.env.IS_STATIC = previousStatic
      if (previousTarget === undefined) delete process.env.THESTRALUI_TARGET
      else process.env.THESTRALUI_TARGET = previousTarget
    }
  }

  const partialStaticConfig = (staticConfig: StaticConfig): StaticConfig => ({
    ...staticConfig,
    baseStyle: undefined,
    defaultProps: {},
    defaultVariants: undefined,
    variants: {},
  })

  const styleOwners = (
    name: string,
    value: unknown,
    staticConfig: StaticConfig
  ): Set<string> | null => {
    const split = resolveSplitStyles({ [name]: value }, partialStaticConfig(staticConfig))
    if (!split) return null

    const inlineStyle = split.viewProps?.style
    if (staticObject(inlineStyle) && Object.keys(inlineStyle).length > 0) {
      return null
    }

    const owners = new Set<string>(Object.keys(split.classNames ?? {}))
    for (const styleObject of Object.values(split.rulesToInsert ?? {}) as any[]) {
      const property = styleObject?.[StyleObjectProperty]
      if (typeof property === 'string') owners.add(property)
    }
    return owners.size > 0 ? owners : null
  }

  const dynamicStyleOwners = (
    name: string,
    staticConfig: StaticConfig
  ): Set<string> | null => {
    // most web style normalization depends only on the prop name. these values
    // exercise the few structured inputs so getSplitStyles can report the
    // normalized CSS property it would own. flex is value-dependent, so include
    // every property produced by both its numeric and CSS-shorthand forms.
    const probeValue =
      name === 'transform'
        ? [{ scale: 1 }]
        : name === 'transformMatrix'
          ? [1, 0, 0, 1, 0, 0]
          : name === 'shadowOffset'
            ? { width: 0, height: 0 }
            : name === 'shadowColor'
              ? 'black'
              : name === 'border' || name === 'outline'
                ? '0 solid transparent'
                : name === 'position'
                  ? 'relative'
                  : name === 'objectFit'
                    ? 'contain'
                    : 0
    const owners = styleOwners(name, probeValue, staticConfig)
    if (!owners || name !== 'flex') return owners
    const shorthandOwners = styleOwners(name, '0 1 auto', staticConfig)
    if (!shorthandOwners) return null
    for (const owner of shorthandOwners) owners.add(owner)
    return owners
  }

  // A native plan can run on either phone. Keep the host when either
  // platform needs to choose a system control at render time.
  const design = options.thestraluiConfig.settings?.design
  const propRules = {
    platform,
    mayUseNativeDesign:
      typeof design === 'string'
        ? design === 'native'
        : design?.ios === 'native' || design?.android === 'native',
    isStyleProp,
    canLowerConditionalStyleProp,
    domStyleAttributes: DOM_STYLE_ATTRIBUTES,
    nativeInputTypes: NATIVE_INPUT_TYPES,
  } as const
  const cssRules = {
    conditionalClassEntry,
    directStyleName,
    dynamicStyleOwners,
    styleOwners,
    staysLiteral(
      name: string,
      value: unknown,
      config: StaticConfig,
      cssProperty: string
    ) {
      const split = resolveSplitStyles({ [name]: value }, partialStaticConfig(config))
      const atomics = Object.values(split?.rulesToInsert ?? {}) as any[]
      return (
        atomics.length === 1 &&
        atomics[0]?.[StyleObjectProperty] === cssProperty &&
        atomics[0]?.[StyleObjectValue] === value
      )
    },
  }

  return {
    resolveComponent: resolve,
    isStyleProp,
    canLowerDynamicStyleProp(name, component, valueKind, dynamic) {
      // a conditional with static branches lowers per-branch on both
      // platforms: each side resolves at compile time, only the test survives
      if (
        !options.disablePartialExtraction &&
        valueKind === 'conditional' &&
        canLowerConditionalStyleProp(name, component)
      ) {
        return true
      }
      // A component resolver receives the complete props object. Without a
      // compiler-derived read set, resolving an opaque dynamic callsite would
      // execute the real resolver with an incomplete props snapshot.
      if ((component.staticConfig as StaticConfig).resolvers?.length) {
        return false
      }
      if (
        !options.disablePartialExtraction &&
        platform === 'web' &&
        isFrontendClassName(name, component)
      ) {
        return true
      }
      return (
        !options.disablePartialExtraction &&
        ((platform === 'web' && !!directStyleName(name, component)) ||
          (platform === 'native' &&
            (directStyleName(name, component) === 'opacity' ||
              (valueKind === 'bailout' &&
                nativeDynamicShape(name, component, dynamic) !== null))))
      )
    },
    developmentDebugInstrumentation(input, result) {
      return developmentDebugInstrumentation(
        input,
        result,
        platform,
        isStyleProp,
        (props, config) => resolveSplitStyles(props, partialStaticConfig(config))
      )
    },
    lowerCandidate(input): LoweringCandidateResult {
      const component = input.component as ThestralUILoweringComponent
      if (!component.canFlatten) {
        const reason =
          component.staticConfig.acceptsClassName === false
            ? `${component.key} does not accept className`
            : component.staticConfig.neverFlatten
              ? `${component.key} is never flattened (behavior HOC)`
              : `${component.key} provides a styled context`
        return bailout(input, 'local/unsupported-target', reason, input.element.span, {
          rule: 6,
        })
      }
      if (platform === 'web' && input.element.isElementProp) {
        return bailout(
          input,
          'local/unsupported-target',
          'Element-valued props retain their component contract'
        )
      }
      // A zero graph has no runtime left to merge a spread into, and a spread the
      // compiler evaluated is still a prop set it cannot attribute to an author's
      // style intent. Both shapes are rejected, so the message is one message.
      if (options.zeroRuntime) {
        const spread = input.element.entries.find((entry) => entry.kind === 'spread')
        if (spread) {
          return bailout(
            input,
            'local/unsafe-style-spread',
            'Zero-runtime rejects prop spreads',
            spread.span,
            {
              rule: 1,
              message: zeroRuleMessage(1, { component: input.element.component.name }),
            }
          )
        }
      }
      const candidate = readCandidateProps(input, propRules)
      if (!candidate.ok) return candidate
      const { props, dynamicStyleEntries, styleObjectStatic, componentOnlyProp } =
        candidate
      // A styled() definition's animation props decide the same things the call
      // site's do, so the lowering decision reads both. completeProps merges
      // them far below, long after this point, and reading only the call site
      // here decided a definition's transition/animation props as if they
      // had never been written: the element flattened and the prop was dropped
      // with no diagnostic. Same merge function and same precedence as
      // completeProps, so there is one answer to "what is this prop's value".
      const animationDefaultProps = component.staticConfig.defaultProps ?? {}
      const animationProps = core.mergeProps(animationDefaultProps, props)
      const animationNames = new Set([
        ...input.element.entries.flatMap((entry) =>
          entry.kind === 'prop' && runtimeAnimationProps.has(entry.name)
            ? [entry.name]
            : []
        ),
        ...Object.keys(animationProps).filter(
          (name) => runtimeAnimationProps.has(name) && animationProps[name] !== undefined
        ),
      ])
      const transitionEntry = input.element.entries.find(
        (entry) => entry.kind === 'prop' && entry.name === 'transition'
      )
      const animatedBy =
        typeof animationProps.animatedBy === 'string'
          ? animationProps.animatedBy.trim()
          : null
      const namedAnimationDriver =
        animatedBy === null
          ? null
          : options.thestraluiConfig.animationDrivers?.[animatedBy]
      const namedCssAnimationDriver =
        platform === 'web' &&
        namedAnimationDriver &&
        !namedAnimationDriver.isStub &&
        namedAnimationDriver.outputStyle === 'css'
          ? (namedAnimationDriver as AnimationDriver)
          : null
      const cssAnimationDriver =
        namedCssAnimationDriver ??
        (animatedBy === null || animatedBy === 'default'
          ? configuredCssAnimationDriver
          : null)
      const resolvedCssTransition =
        animationNames.has('transition') && cssAnimationDriver
          ? resolveStaticCssTransition(
              animationProps.transition,
              cssAnimationDriver.animations ?? {}
            )
          : null
      // onto props, not animationProps: props is what completeProps merges over
      // the defaults, so this is also how a resolved definition transition wins
      // over the preset name the definition wrote
      if (resolvedCssTransition !== null) {
        props.transition = resolvedCssTransition
      }
      const animatedByNeedsRuntime =
        animationNames.has('animatedBy') &&
        !animationNames.has('transition') &&
        (dynamicStyleEntries.length > 0 ||
          Object.keys(animationProps).some(
            (name) =>
              name !== 'animatedBy' &&
              ((isStyleProp(name, component) &&
                typeof animationProps[name] === 'string' &&
                animationProps[name].includes(':')) ||
                name === 'animationConfig' ||
                name === 'forceStyle' ||
                name === 'onTransition')
          ))
      const runtimeAnimationRequired =
        (animationNames.has('transition') && resolvedCssTransition === null) ||
        [...animationNames].some(
          (name) => name !== 'transition' && name !== 'animatedBy'
        ) ||
        animatedByNeedsRuntime
      const cssPlan = planDynamicStyles(
        input,
        props,
        dynamicStyleEntries,
        platform === 'web' && !options.disablePartialExtraction,
        resolvedCssTransition,
        cssRules
      )
      const { inlineCoversAll, supportsWebConditionalClasses } = cssPlan
      // a theme name of any value selects a theme, while themeInverse only opens a
      // boundary when it is on
      const themeEntry = componentOnlyProp('theme')
      const themeInverseEntry = componentOnlyProp('themeInverse')
      const themeBoundary = themeEntry.unknown || 'theme' in props
      if (themeBoundary || themeInverseEntry.unknown || props.themeInverse) {
        const themeProp = themeBoundary ? 'theme' : 'themeInverse'
        return bailout(
          input,
          'local/unsupported-target',
          'Theme boundary candidates remain on the runtime path',
          input.element.span,
          {
            rule: 4,
            message: zeroThemeBoundaryMessage(input.element.component.name, themeProp),
          }
        )
      }
      // asChild makes createComponent render a Slot: it merges its props into
      // the single child and emits no element of its own. a flattened host view
      // would add a wrapper the runtime never renders, and the child would
      // never receive the merged props. both platforms.
      const asChild = componentOnlyProp('asChild')
      if (asChild.unknown || props.asChild) {
        return bailout(
          input,
          'local/unsupported-target',
          'asChild renders a Slot, not a host view',
          asChild.span
        )
      }
      // group and container props publish separate keys in the same context:
      // group writes the group name, container writes '@' and '@name'. descendants read it
      // for `group-name-*` and `@name-*` clauses, so a flattened provider
      // silently breaks every consumer under it. web compiles these to CSS
      // container rules instead, so only native needs the bail.
      if (
        platform === 'native' &&
        ('group' in props ||
          'container' in props ||
          'containerName' in props ||
          'containerType' in props)
      ) {
        return bailout(
          input,
          'local/unsupported-target',
          'Native group and container providers remain on the runtime path'
        )
      }
      const animatedBailout = () =>
        bailout(
          input,
          'local/unsupported-target',
          'Animated candidates remain on the runtime path',
          transitionEntry?.span,
          {
            rule: 5,
            message: zeroRuleMessage(5, {
              detail: `the animation configured on ${input.element.component.name}`,
            }),
          }
        )
      if (runtimeAnimationRequired && !cssAnimationDriver) return animatedBailout()
      if (
        platform === 'web' &&
        (dynamicStyleEntries.length > 0 || runtimeAnimationRequired) &&
        !inlineCoversAll &&
        !supportsWebConditionalClasses &&
        component.partialRuntimeSafe
      ) {
        const hasSpread = input.element.entries.some(
          (entry) => entry.kind === 'spread' && entry.value.kind !== 'static'
        )
        const unsupportedRuntimeStyle = input.element.entries.find(
          (entry) =>
            entry.kind === 'prop' &&
            isStyleProp(entry.name, component) &&
            !runtimeAnimationProps.has(entry.name) &&
            !directStyleName(entry.name, component)
        )
        if (!hasSpread && !unsupportedRuntimeStyle) {
          const dynamicOwners = new Set<string>()
          let canProveDynamicOwnership = true
          for (const entry of dynamicStyleEntries) {
            if (entry.kind !== 'prop') continue
            const name = directStyleName(entry.name, component)
            if (!name) {
              canProveDynamicOwnership = false
              break
            }
            const owners = dynamicStyleOwners(
              name,
              component.staticConfig as StaticConfig
            )
            if (!owners) {
              canProveDynamicOwnership = false
              break
            }
            for (const owner of owners) dynamicOwners.add(owner)
          }
          const staticStyleEntries = canProveDynamicOwnership
            ? input.element.entries.filter((entry) => {
                if (entry.kind !== 'prop' || entry.value.kind !== 'static') return false
                if (runtimeAnimationProps.has(entry.name)) return false
                const name = directStyleName(entry.name, component)
                if (!name) return false
                const owners = styleOwners(
                  name,
                  entry.value.value,
                  component.staticConfig as StaticConfig
                )
                return !!owners && !cssOwnersConflict(owners, dynamicOwners)
              })
            : []
          if (staticStyleEntries.length > 0) {
            const partialProps: Record<string, unknown> = {}
            for (const entry of staticStyleEntries) {
              if (entry.kind === 'prop' && entry.value.kind === 'static') {
                partialProps[entry.name] = entry.value.value
              }
            }
            const partialSplit = resolveSplitStyles(
              partialProps,
              partialStaticConfig(component.staticConfig as StaticConfig)
            )
            const partialInlineStyle = partialSplit?.viewProps?.style
            const hasPartialInlineStyle =
              staticObject(partialInlineStyle) &&
              Object.keys(partialInlineStyle).length > 0
            if (partialSplit && !hasPartialInlineStyle) {
              const artifacts = extractedStyleArtifacts(
                partialSplit,
                partialProps,
                options.thestraluiConfig,
                false
              )
              if (artifacts.className) {
                if (input.element.form !== 'jsx') {
                  const propsEdits = compiledPropsEdits(
                    input,
                    staticStyleEntries,
                    objectClassName(artifacts.className)
                  )
                  if (propsEdits) {
                    return {
                      ok: true,
                      edits: propsEdits,
                      css: artifacts.css,
                      imports: [],
                      flattened: false,
                    }
                  }
                } else {
                  return {
                    ok: true,
                    edits: jsxPropsEdits(
                      input.element,
                      staticStyleEntries,
                      jsxClassName(artifacts.className)
                    ),
                    css: artifacts.css,
                    imports: [],
                    flattened: false,
                  }
                }
              }
            }
          }
        }
      }
      if (runtimeAnimationRequired) return animatedBailout()
      const supportsNativeDynamicStyles =
        platform === 'native' &&
        !options.disablePartialExtraction &&
        (input.element.form === 'jsx' || input.element.propsSpan !== null) &&
        dynamicStyleEntries.every(
          (entry) =>
            entry.kind === 'prop' &&
            (directStyleName(entry.name, component) === 'opacity' ||
              (entry.value.kind === 'conditional' &&
                canLowerConditionalStyleProp(entry.name, component)) ||
              (entry.value.kind === 'bailout' &&
                nativeDynamicShape(entry.name, component, entry.value.dynamic) !== null))
        )
      if (
        dynamicStyleEntries.length > 0 &&
        !inlineCoversAll &&
        !supportsNativeDynamicStyles &&
        !supportsWebConditionalClasses
      ) {
        const entry = dynamicStyleEntries[0]!
        return bailout(
          input,
          'local/dynamic-style-value',
          `Style prop ${entry.kind === 'prop' ? entry.name : 'unknown'} could not be safely extracted`,
          entry.span
        )
      }
      const resolvedStyleStaticConfig = core.getStyleStaticConfig(
        component.staticConfig,
        options.thestraluiConfig
      )
      const staticDefaultProps = resolvedStyleStaticConfig.defaultProps ?? {}
      const defaultProps =
        platform === 'web' &&
        !component.staticConfig.isText &&
        options.thestraluiConfig.settings.defaultPosition === 'relative' &&
        staticDefaultProps.position === undefined
          ? core.mergeProps({ position: 'relative' }, staticDefaultProps)
          : staticDefaultProps
      let completeProps = core.mergeProps(defaultProps, props)
      if (platform === 'native' && component.domTag && props.display === 'flex') {
        completeProps = core.mergeProps(
          core.mergeProps(defaultProps, NATIVE_FLEX_DEFAULTS),
          props
        )
      }
      const domStyleProgram = input.element.entries.find(
        (entry) =>
          entry.kind === 'prop' &&
          entry.name === 'style' &&
          entry.value.kind === 'dom-style'
      )
      if (platform === 'native' && !component.domTag && domStyleProgram) {
        return bailout(
          input,
          'local/unsupported-target',
          'Native style() pieces remain on the runtime path'
        )
      }
      // Native Text resolves static line limits like styles, even without a
      // web variant. DOM primitives and dynamic RN props keep their own value.
      const resolveLineLimit =
        platform === 'native' &&
        !component.domTag &&
        component.staticConfig.isText &&
        !input.element.entries.some(
          (entry) =>
            entry.kind === 'prop' &&
            entry.name === 'numberOfLines' &&
            entry.value.kind !== 'static'
        )
      const isResolvedProp = (name: string) =>
        isStyleProp(name, component) || (!!resolveLineLimit && name === 'numberOfLines')
      const resolveBranch = (target: DynamicStyleEntry, value: unknown) => {
        const branchProps: Record<string, unknown> = {}
        if (styleObjectStatic) branchProps.style = styleObjectStatic
        if (target.styleMember) {
          branchProps.style = { ...styleObjectStatic, [target.name]: value }
        }
        for (const entry of input.element.entries) {
          if (entry === target) {
            branchProps[target.name] = value
            continue
          }
          if (entry.kind === 'child' || entry.value.kind !== 'static') continue
          if (entry.kind === 'spread') {
            if (staticObject(entry.value.value))
              Object.assign(branchProps, entry.value.value)
          } else {
            branchProps[entry.name] = entry.value.value
          }
        }
        if (component.domTag && branchProps.hidden) branchProps.display = 'none'
        if (resolvedCssTransition !== null) {
          branchProps.transition = resolvedCssTransition
        }
        if (component.domTag && platform === 'native') {
          for (const [name, styleKey] of DOM_STYLE_ATTRIBUTES) {
            if (name in branchProps) {
              branchProps[styleKey] = branchProps[name]
              delete branchProps[name]
            }
          }
        }
        const branchCompleteProps =
          platform === 'native' && component.domTag && branchProps.display === 'flex'
            ? core.mergeProps(
                core.mergeProps(defaultProps, NATIVE_FLEX_DEFAULTS),
                branchProps
              )
            : core.mergeProps(defaultProps, branchProps)
        // the same platform-clause reduction the unconditional props get: a
        // branch resolves through the full pipeline, so a clause left standing
        // here would be decided by the build machine instead of the bundle
        if (platform === 'native') {
          for (const [name, value] of Object.entries(branchCompleteProps)) {
            const clause = isResolvedProp(name) ? nativeClauseValue(value) : null
            if (clause === null || clause === 'live') continue
            if (clause.matched) branchCompleteProps[name] = clause.payload
            else delete branchCompleteProps[name]
          }
        }
        const branchSplit = resolveSplitStyles(
          branchCompleteProps,
          component.staticConfig,
          cssAnimationDriver,
          component.displayName
        )
        return { branchProps, branchSplit }
      }
      // native resolution evaluates clauses against the build machine's current
      // state, so folding a call-site, styled base, or variant clause would freeze
      // that state into the bundle.
      if (platform === 'native') {
        const isClauseValue = (name: string, value: unknown) =>
          isResolvedProp(name) &&
          ((typeof value === 'string' && flatClausePattern.test(value)) ||
            isClauseObjectValue(value))
        // a clause can also sit inside a variant definition, where it never
        // appears as a prop: variants: { big: { true: { width: 'gt-lg:999px' } } }.
        // those live in the styled definition, which this element cannot rewrite,
        // so a clause there retains whatever kind it is.
        const defaultVariants = component.staticConfig.defaultVariants ?? {}
        const definitionCarriesClause =
          Object.entries(resolvedStyleStaticConfig.baseStyle ?? {}).some(
            ([name, value]) => isClauseValue(name, value)
          ) ||
          Object.entries(component.staticConfig.variants ?? {}).some(
            ([variantName, definitions]) =>
              (completeProps[variantName] !== undefined ||
                defaultVariants[variantName] !== undefined) &&
              staticObject(definitions) &&
              Object.values(definitions).some(
                (definition) =>
                  staticObject(definition) &&
                  Object.entries(definition).some(([name, value]) =>
                    isClauseValue(name, value)
                  )
              )
          )
        if (definitionCarriesClause) {
          return bailout(
            input,
            'local/unsupported-target',
            'Native conditional value programs remain on the runtime path'
          )
        }
        const reducedProps: Record<string, unknown> = {}
        for (const [name, value] of Object.entries(completeProps)) {
          const clause = isResolvedProp(name) ? nativeClauseValue(value) : null
          if (clause === 'live') {
            return bailout(
              input,
              'local/unsupported-target',
              'Native conditional value programs remain on the runtime path'
            )
          }
          if (clause === null) {
            reducedProps[name] = value
            continue
          }
          if (clause.matched) reducedProps[name] = clause.payload
        }
        completeProps = reducedProps
        // a conditional leaf is a clause program the same way a direct prop is,
        // and resolveBranch reduces the ones that fold
        for (const entry of dynamicStyleEntries) {
          if (entry.value.kind !== 'conditional') continue
          for (const leaf of collectLeaves(entry.value.tree)) {
            if (nativeClauseValue(leaf.value) !== 'live') continue
            return bailout(
              input,
              'local/unsupported-target',
              'Native conditional value programs remain on the runtime path'
            )
          }
        }
      }
      const split = resolveSplitStyles(
        completeProps,
        component.staticConfig,
        cssAnimationDriver,
        component.displayName
      )
      if (!split) {
        return bailout(
          input,
          'local/style-resolution-failed',
          'getSplitStyles returned no static result'
        )
      }
      const nativeMetrics = platform === 'native' ? nativeTextMetrics(split) : null
      if (nativeMetrics) nativeTextMetricsByElement.set(input.element, nativeMetrics)
      const hasDynamicFontSize = dynamicStyleEntries.some((entry) => {
        const name = directStyleName(entry.name, component)
        return name === 'fontFamily' || name === 'fontSize'
      })
      const hasUnresolvedNativeLineHeight =
        typeof nativeMetrics?.lineHeight === 'number' &&
        nativeMetrics.fontSize === undefined &&
        !hasDynamicFontSize
      const hasDynamicTextMetric = dynamicStyleEntries.some((entry) => {
        const name = directStyleName(entry.name, component)
        return (
          name === 'fontFamily' ||
          name === 'fontSize' ||
          name === 'lineHeight' ||
          (name === null && !!component.staticConfig.variants?.[entry.name])
        )
      })
      const changesInheritedNativeFontSize =
        nativeMetrics?.fontSize !== undefined && nativeMetrics.lineHeight === undefined
      const childMayBeElement = hasChildThatMayRenderReactNode(input.element)
      // a text whose own metrics are complete and static hands them to element
      // children through its _withStableStyle wrapper, as the runtime Text does
      const nativeTextScope =
        platform === 'native' &&
        component.staticConfig.isText &&
        !component.domTag &&
        childMayBeElement &&
        !hasDynamicTextMetric &&
        typeof nativeMetrics?.fontSize === 'number' &&
        nativeMetrics.lineHeight !== undefined
          ? { fontSize: nativeMetrics.fontSize, lineHeight: nativeMetrics.lineHeight }
          : null
      // a flattened text without complete static metrics cannot hand the
      // shared metric context to a runtime child; the component path does.
      if (
        platform === 'native' &&
        component.staticConfig.isText &&
        !component.domTag &&
        (hasUnresolvedNativeLineHeight ||
          changesInheritedNativeFontSize ||
          (childMayBeElement &&
            !nativeTextScope &&
            (nativeMetrics !== null || hasDynamicTextMetric)) ||
          input.module.elements.some(
            (ancestor) =>
              ancestor !== input.element &&
              ancestor.span.start < input.element.span.start &&
              ancestor.span.end > input.element.span.end &&
              nativeTextMetricsByElement.has(ancestor)
          ))
      ) {
        return bailout(
          input,
          'local/unsupported-target',
          'Native text metrics need the runtime Text provider for this subtree'
        )
      }
      if (
        split.programLifecycleStyleKeys?.enter?.size ||
        split.programLifecycleStyleKeys?.exit?.size
      ) {
        return bailout(
          input,
          'local/unsupported-target',
          'Lifecycle value programs remain on the runtime path',
          input.element.span,
          {
            rule: 5,
            message: zeroRuleMessage(5, {
              detail: `an enter or exit style program on ${input.element.component.name}`,
            }),
          }
        )
      }
      const flatTag =
        component.domTag ??
        (typeof props.render === 'string'
          ? props.render
          : typeof defaultProps.render === 'string'
            ? defaultProps.render
            : component.staticConfig.isText
              ? 'span'
              : 'div')
      const tagEdits = replaceTag(
        input.element,
        input.element.form === 'jsx' ? flatTag : JSON.stringify(flatTag)
      )

      const hostProps = classifyHostProps(
        input,
        platform,
        component.domTag,
        isResolvedProp,
        isInvalidHostStyleProp
      )
      if (!hostProps.ok) return hostProps
      const { isPropIgnored, spreadReplacement } = hostProps
      let { styleEntries } = hostProps
      const webPropEdits: SourceEdit[] =
        platform === 'web'
          ? input.element.entries.flatMap((entry) => {
              if (entry.kind !== 'prop' || entry.name !== 'testID') return []
              const content = input.source.slice(entry.span.start, entry.span.end)
              const nameOffset = content.indexOf('testID')
              if (nameOffset === -1) return []
              const alreadyQuoted =
                content[nameOffset - 1] === '"' || content[nameOffset - 1] === "'"
              return [
                {
                  start: entry.span.start + nameOffset,
                  end: entry.span.start + nameOffset + 'testID'.length,
                  content:
                    input.element.form === 'jsx' || alreadyQuoted
                      ? 'data-testid'
                      : `'data-testid'`,
                  origin: entry.span,
                },
              ]
            })
          : []
      const webDOMResult =
        platform === 'web' && component.domTag
          ? webDOMProps(input, component.domTag)
          : { edits: [] as SourceEdit[], additions: [] as [string, string][] }
      webPropEdits.push(...webDOMResult.edits)

      if (platform === 'native') {
        const nativeStyleResolved = split.viewProps?.style
        const needsMeasuredCorners = createCornerCheck(
          !!component.domTag || !!component.staticConfig.isText
        )
        if (
          staticObject(nativeStyleResolved) &&
          needsMeasuredCorners(nativeStyleResolved)
        ) {
          return bailout(input, 'local/unsupported-target', measuredCornerReason)
        }
        // Theme-backed values arrive as sentinel strings under
        // resolveValues: 'except-theme'. Split them out the way V2's
        // extractToNative did: plain styles stay hoisted and static, themed
        // keys read the live theme through _withStableStyle so a flattened
        // component still updates when the theme changes.
        let themedStyleKeys: Record<string, string> | null = null
        let nativeStyle = nativeStyleResolved
        if (staticObject(nativeStyleResolved)) {
          for (const [styleKey, styleValue] of Object.entries(nativeStyleResolved)) {
            if (!core.containsThemeRef(styleValue)) continue
            const themeKey = core.themeRefKey(styleValue)
            if (!themeKey) {
              return bailout(
                input,
                'local/dynamic-style-value',
                `Style ${styleKey} uses a theme value in a compound or modified position that compiled output cannot represent`
              )
            }
            ;(themedStyleKeys ||= {})[styleKey] = themeKey
          }
          if (themedStyleKeys) {
            const plain: Record<string, unknown> = {}
            for (const [styleKey, styleValue] of Object.entries(nativeStyleResolved)) {
              if (!(styleKey in themedStyleKeys)) plain[styleKey] = styleValue
            }
            nativeStyle = plain
          }
        } else if (core.containsThemeRef(nativeStyleResolved)) {
          return bailout(
            input,
            'local/dynamic-style-value',
            'Theme values inside non-object native style output stay on the runtime path'
          )
        }
        if (!isSerializableStyle(nativeStyle)) {
          return bailout(
            input,
            'local/unsupported-target',
            'Native style output is not a static serializable value'
          )
        }
        // FontLanguage swaps a family for its `<family>_<language>` font at
        // runtime, so values resolved from a family that has one stay live
        if (component.staticConfig.isText && staticObject(nativeStyleResolved)) {
          const conf = options.thestraluiConfig
          const family = String(split.fontFamily || conf.defaultFontToken).replace(
            /^\$/,
            ''
          )
          if (
            Object.keys(nativeStyleResolved).some(
              (key) =>
                key.startsWith('font') || key === 'lineHeight' || key === 'letterSpacing'
            ) &&
            Object.keys(conf.fontsParsed).some((name) => name.startsWith(`${family}_`))
          ) {
            return bailout(
              input,
              'local/dynamic-style-value',
              `Font ${family} has FontLanguage variants, so its values resolve at runtime`
            )
          }
        }
        const nativeStyleLocal = unusedIdentifier(
          input.source,
          `__ThestralUINativeStyle${input.element.span.start}`
        )
        // non-style props the runtime resolves from the component's defaults,
        // such as a styled() numberOfLines or allowFontScaling, go on the host
        // ahead of the call site's own props and spreads, which still win.
        // suppressHighlighting only changes how pressed text looks
        const pressable = input.element.entries.some(
          (entry) => entry.kind === 'prop' && /^on[A-Z]/.test(entry.name)
        )
        // Text styles can project to RN props. A variant like numberOfLines
        // may itself be consumed, so only a surviving prop can override the split.
        const hostDefaults = Object.keys(staticDefaultProps)
        if (component.staticConfig.isText) {
          for (const name of ['selectable', 'numberOfLines', 'ellipsizeMode']) {
            if (!hostDefaults.includes(name)) hostDefaults.push(name)
          }
        }
        const survivesOnHost = (name: string) =>
          !isPropIgnored(name) &&
          (name in props ||
            input.element.entries.some(
              (entry) => entry.kind === 'prop' && entry.name === name
            ))
        const defaultViewProps = component.domTag
          ? []
          : hostDefaults.filter(
              (name) =>
                name !== 'style' &&
                split.viewProps &&
                name in split.viewProps &&
                (name !== 'suppressHighlighting' || pressable) &&
                !survivesOnHost(name)
            )
        for (const name of defaultViewProps) {
          const value = (split.viewProps as Record<string, unknown>)[name]
          if (
            input.element.form !== 'jsx' ||
            !(
              value === null ||
              typeof value === 'string' ||
              typeof value === 'boolean' ||
              (typeof value === 'number' && Number.isFinite(value))
            )
          ) {
            return bailout(
              input,
              'local/unsupported-target',
              `Default prop ${name} cannot be written onto the flattened host`
            )
          }
        }
        const defaultPropEdits = defaultViewProps.length
          ? [
              {
                start: input.element.component.span.end,
                end: input.element.component.span.end,
                content: defaultViewProps
                  .map(
                    (name) =>
                      ` ${name}={${JSON.stringify((split.viewProps as Record<string, unknown>)[name])}}`
                  )
                  .join(''),
                origin: input.element.component.span,
              },
            ]
          : []
        // the native style engine pushes the runtime's exact keys, so its base keeps them
        const usesNativeFastPath =
          !!themedStyleKeys &&
          !!options.experimentalNativeFastPath &&
          dynamicStyleEntries.length === 0 &&
          !input.element.entries.some((entry) => entry.kind === 'spread')
        const nativeStyleImports = [
          {
            content: `\nfunction ${nativeStyleLocal}() { return ${nativeStyleLocal}._ ?? (${nativeStyleLocal}._ = ${serializeNativeStyle(collapseNativeShorthands(nativeStyle) ?? {})}); } ${nativeStyleLocal}();`,
            origin: input.element.component.span,
          },
        ]
        const nativeStyleSource = `${nativeStyleLocal}._ ?? ${nativeStyleLocal}()`
        let nativeFastPath:
          | {
              imports: { content: string; origin: MaterializedElement['span'] }[]
              mappingLocal: string
            }
          | undefined
        if (usesNativeFastPath) {
          const mappingLocal = unusedIdentifier(
            input.source,
            `__ThestralUINativeMapping${input.element.span.start}`
          )
          nativeFastPath = {
            mappingLocal,
            imports: [
              {
                content: `\nconst ${mappingLocal} = ${JSON.stringify(themedStyleKeys)};`,
                origin: input.element.component.span,
              },
            ],
          }
        }
        if (component.domTag) {
          if (themedStyleKeys) {
            return bailout(
              input,
              'local/unsupported-target',
              'Theme values on DOM-tag native output stay on the runtime path'
            )
          }
          const row = TAGS[component.domTag]
          const basePrimitive = NATIVE_BACKING[row.backing].primitive
          let primitive = basePrimitive
          const propsResult = nativeDOMProps(input, component.domTag)
          if (propsResult.diagnostic) {
            return bailout(
              input,
              'local/unsupported-target',
              propsResult.diagnostic,
              propsResult.diagnosticSpan
            )
          }
          styleEntries = [...new Set([...styleEntries, ...propsResult.consumed])]
          let nativeDOMStyleSource = nativeStyleSource
          let nativeDOMMetrics = nativeMetrics
          let runtimeStyleSource: string | null = null
          if (
            domStyleProgram?.kind === 'prop' &&
            domStyleProgram.value.kind === 'dom-style'
          ) {
            const needsRuntime = domStyleProgram.value.items.some(
              (item) =>
                item.value.kind === 'static' &&
                staticObject(item.value.value) &&
                (Object.keys(item.value.value).some((property) =>
                  nativeRuntimeOnlyStyleProperties.has(property)
                ) ||
                  Object.values(item.value.value).some(
                    (value) =>
                      (typeof value === 'string' &&
                        (flatClausePattern.test(value) ||
                          nativeInheritedKeywordPattern.test(value))) ||
                      isClauseObjectValue(value)
                  ))
            )
            const itemSources: string[] = []
            for (const item of domStyleProgram.value.items) {
              if (item.value.kind !== 'static' || !staticObject(item.value.value)) {
                return bailout(
                  input,
                  'local/dynamic-style-value',
                  'Every style() handle in a style array must be statically evaluable',
                  item.value.span
                )
              }
              if (
                Object.values(item.value.value).some(
                  (value) =>
                    typeof value === 'string' && nativeInitialKeywordPattern.test(value)
                )
              ) {
                return bailout(
                  input,
                  'local/unsupported-target',
                  'Native DOM style() does not support the CSS initial keyword, matching the pinned upstream limitation',
                  item.value.span
                )
              }
              let value: string
              if (needsRuntime) {
                value = JSON.stringify(item.value.value)
              } else {
                const itemSplit = resolveSplitStyles(
                  item.value.value,
                  partialStaticConfig(component.staticConfig)
                )
                const itemStyle = itemSplit?.viewProps?.style
                if (staticObject(itemStyle) && needsMeasuredCorners(itemStyle)) {
                  return bailout(input, 'local/unsupported-target', measuredCornerReason)
                }
                if (
                  !itemSplit ||
                  !isSerializableStyle(itemStyle) ||
                  core.containsThemeRef(itemStyle)
                ) {
                  return bailout(
                    input,
                    'local/unsupported-target',
                    'Native style() output is not serializable',
                    item.value.span
                  )
                }
                nativeDOMMetrics = mergeNativeTextMetrics(
                  nativeDOMMetrics,
                  nativeTextMetrics(itemSplit)
                )
                value = serializeNativeStyle(itemStyle ?? {})
              }
              const condition = item.condition
                ? input.source.slice(item.condition.start, item.condition.end)
                : null
              itemSources.push(condition ? `(${condition}) && ${value}` : value)
            }
            if (needsRuntime) {
              primitive = `DOMRuntime${basePrimitive.slice('DOM'.length)}`
              runtimeStyleSource = `[${itemSources.join(', ')}]`
            } else {
              nativeDOMStyleSource = `[${[nativeDOMStyleSource, ...itemSources].join(', ')}]`
            }
          }
          return emitNativeDom(input, {
            domTag: component.domTag,
            primitive,
            primitiveModule: NATIVE_PRIMITIVE_MODULE,
            wrapsLiteralText: NATIVE_BACKING[row.backing].wrapsLiteralText,
            propsResult,
            nativeDOMStyleSource,
            nativeDOMMetrics,
            runtimeStyleSource,
            nativeStyleImports,
            styleEntries,
            spreadReplacement,
          })
        }
        return emitNativeHost(input, {
          options,
          nativeName: component.staticConfig.isText ? 'Text' : 'View',
          nativeFastPath,
          nativeStyleImports,
          nativeStyleSource,
          nativeTextScope,
          defaultViewProps,
          defaultPropEdits,
          themedStyleKeys,
          hasDynamicStyles: dynamicStyleEntries.length > 0,
          styleEntries,
          spreadReplacement,
          expressions: () =>
            nativeExpressions(input, {
              split,
              dynamicStyleEntries,
              directStyleName,
              shapeOf: (entry) =>
                entry.value.kind === 'bailout'
                  ? nativeDynamicShape(entry.name, component, entry.value.dynamic)
                  : null,
              containsThemeRef: (value) => core.containsThemeRef(value),
              serializeNativeStyle,
              needsMeasuredCorners,
              nativeStyleSource,
              themedStyleKeys,
              collectLeaves,
              resolveBranch,
            }),
        })
      }
      return emitCss(input, {
        plan: cssPlan,
        split,
        props,
        domStyleProgram,
        styleEntries,
        spreadReplacement,
        tagEdits,
        webPropEdits,
        additions: webDOMResult.additions,
        extract: (style, values, includeRuntimeBase) =>
          extractedStyleArtifacts(
            style,
            values,
            options.thestraluiConfig,
            includeRuntimeBase,
            includeRuntimeBase && Boolean(component.staticConfig.styleFrontend)
          ),
        resolveStyleHandle: (value) =>
          resolveSplitStyles(value, partialStaticConfig(component.staticConfig)),
        frontendClassDomain,
        collectLeaves,
        resolveBranch,
      })
    },
  }
}
