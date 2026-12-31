import type { createThestralUICompilerHost } from '../compilerHost'
import type { LoadedComponents } from '../node/bundleConfig'

type Host = ReturnType<typeof createThestralUICompilerHost>
export type CandidateInput = Parameters<Host['lowerCandidate']>[0]
export type CandidateResult = ReturnType<Host['lowerCandidate']>
export type SourceEdit = Extract<CandidateResult, { ok: true }>['edits'][number]
export type MaterializedElement = CandidateInput['element']
export type StaticConfig = LoadedComponents['nameToInfo'][string]['staticConfig']
export type PropEntry = Extract<MaterializedElement['entries'][number], { kind: 'prop' }>
export type DynamicStyleEntry = PropEntry & {
  /** A member of the element's style object, lowered like the direct prop of its name. */
  styleMember?: true
}

type Rejected = Extract<CandidateResult, { ok: false }>
type ZeroRule = NonNullable<Rejected['bailout']['zeroRule']>

// A component can render a different host on the device even when the
// portable descriptor evaluated by the compiler is a plain styled frame.
export function canFlatten(config: StaticConfig, target: 'web' | 'native') {
  return (
    config.acceptsClassName !== false &&
    !config.isHOC &&
    (!config.neverFlatten || (config.neverFlatten === 'native' && target === 'web')) &&
    !config.context
  )
}

export function staticObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function bailout(
  input: CandidateInput,
  code:
    | 'local/unsupported-target'
    | 'local/dynamic-style-value'
    | 'local/unsafe-style-spread'
    | 'local/style-resolution-failed'
    | 'local/unsupported-child',
  message: string,
  span: MaterializedElement['span'] = input.element.span,
  zero?: { rule: ZeroRule; message?: string },
  prop?: string
): Rejected {
  return {
    ok: false,
    bailout: {
      code,
      kind: 'local',
      message,
      span,
      component: input.element.component.name,
      ...(prop && { prop }),
      ...(zero && { zeroRule: zero.rule, zeroMessage: zero.message }),
    },
  }
}

const nativeAccessibilityAliases = new Set([
  'accessibilityLabel',
  'accessibilityLabelledBy',
  'accessibilityRole',
  'accessibilityState',
  'accessibilityLiveRegion',
])

const runtimeEventProps = new Set([
  'onHoverIn',
  'onHoverOut',
  'onLongPress',
  'onPress',
  'onPressIn',
  'onPressOut',
])

// native-only: usePointerEvents maps these to touch events at runtime; a
// flattened bare RN View ignores them (RN's W3C pointer events are flag-gated
// off). on web they are real DOM events and pass through, so no bail there.
const nativePointerEventProps = new Set([
  'onPointerCancel',
  'onPointerDown',
  'onPointerEnter',
  'onPointerLeave',
  'onPointerMove',
  'onPointerUp',
])

interface PropRules {
  platform: CandidateInput['target']
  mayUseNativeDesign: boolean
  isStyleProp: Host['isStyleProp']
  canLowerConditionalStyleProp: Host['isStyleProp']
  domStyleAttributes: ReadonlyMap<string, string>
  nativeInputTypes: readonly string[]
}

// Collect the static snapshot once, retaining the source entries for any
// members whose value must still be decided when the component renders.
export function readCandidateProps(
  input: CandidateInput,
  rules: PropRules
):
  | Rejected
  | {
      ok: true
      props: Record<string, unknown>
      dynamicStyleEntries: DynamicStyleEntry[]
      styleObjectStatic: Record<string, unknown> | null
      componentOnlyProp(name: string): {
        unknown: boolean
        span: MaterializedElement['span'] | undefined
      }
    } {
  const {
    platform,
    isStyleProp,
    canLowerConditionalStyleProp,
    domStyleAttributes,
    nativeInputTypes,
  } = rules
  const component = input.component as CandidateInput['component'] & {
    staticConfig: StaticConfig
    domTag?: string
  }
  const props: Record<string, unknown> = {}
  for (const entry of input.element.entries) {
    if (entry.kind === 'child' || entry.value.kind !== 'static') continue
    if (entry.kind === 'spread') {
      if (!staticObject(entry.value.value)) {
        return bailout(
          input,
          'local/unsafe-style-spread',
          'Static spread did not materialize to an object',
          entry.span
        )
      }
      Object.assign(props, entry.value.value)
    } else {
      props[entry.name] = entry.value.value
    }
  }
  const needsAccessibilityMapping = (name: string) =>
    platform === 'web'
      ? nativeAccessibilityAliases.has(name)
      : name === 'disabled' ||
        name === 'aria-modal' ||
        (name === 'accessibilityRole' &&
          component.staticConfig.defaultProps?.role != null)
  if (
    !component.domTag &&
    (input.element.entries.some(
      (entry) => entry.kind === 'prop' && needsAccessibilityMapping(entry.name)
    ) ||
      Object.keys(props).some(needsAccessibilityMapping) ||
      Object.keys(component.staticConfig.defaultProps ?? {}).some(
        needsAccessibilityMapping
      ))
  ) {
    return bailout(
      input,
      'local/unsupported-target',
      platform === 'web'
        ? 'Native accessibility props require runtime ARIA mapping'
        : 'Native host accessibility props require runtime mapping'
    )
  }
  if (component.staticConfig.resolvers?.length) {
    const unresolvedProps = input.element.entries.filter(
      (entry) => entry.kind === 'prop' && entry.value.kind !== 'static'
    )
    // One conditional with static leaves is still a complete prop set:
    // lowerCandidate evaluates the full resolver chain once per branch.
    // Multiple unknown props would require a cross-product/read set, so
    // they remain on the runtime path.
    const onlyStaticBranchConditional =
      unresolvedProps.length === 1 &&
      unresolvedProps[0]?.kind === 'prop' &&
      unresolvedProps[0].value.kind === 'conditional' &&
      canLowerConditionalStyleProp(unresolvedProps[0].name, component)
    const unresolvedProp = onlyStaticBranchConditional ? undefined : unresolvedProps[0]
    if (unresolvedProp?.kind === 'prop') {
      return bailout(
        input,
        'local/dynamic-style-value',
        `Component resolver prop ${unresolvedProp.name} could not be evaluated`,
        unresolvedProp.span,
        undefined,
        unresolvedProp.name
      )
    }
  }
  // asChild, disableOptimization and themeInverse each asked only whether the
  // prop was PRESENT, so a false value retained a component that requested
  // none of the runtime behavior the branch exists for. read the materialized
  // value instead, and treat a prop the compiler could not evaluate as active.
  // a later duplicate wins, so the last entry decides and any unevaluated
  // entry for that name makes the answer unknown.
  const componentOnlyProp = (name: string) => {
    let span: MaterializedElement['entries'][number]['span'] | undefined
    let unknown = false
    for (const entry of input.element.entries) {
      if (entry.kind !== 'prop' || entry.name !== name) continue
      span = entry.span
      if (entry.value.kind !== 'static') unknown = true
    }
    return { unknown, span }
  }
  // A native opt-in replaces the host at runtime. The ordinary styled
  // path (including native={false}) still lowers to a plain view.
  if (platform === 'native' && component.staticConfig.renderNative) {
    const native = componentOnlyProp('native')
    const requested = native.unknown || props.native
    if (requested ?? rules.mayUseNativeDesign) {
      return bailout(
        input,
        'local/unsupported-target',
        requested
          ? 'The native prop selects a platform control at runtime'
          : 'The app design can select a platform control at runtime',
        native.span
      )
    }
  }
  const disableOptimization = componentOnlyProp('disableOptimization')
  if (disableOptimization.unknown || props.disableOptimization) {
    return bailout(
      input,
      'local/unsupported-target',
      'disableOptimization keeps the component on the runtime path',
      disableOptimization.span
    )
  }
  if (component.domTag && props.hidden) props.display = 'none'
  if (component.domTag && platform === 'native') {
    for (const [name, styleKey] of domStyleAttributes) {
      if (name in props) {
        props[styleKey] = props[name]
        delete props[name]
      }
    }
  }
  if (
    platform === 'native' &&
    component.domTag === 'input' &&
    typeof props.type === 'string' &&
    !nativeInputTypes.includes(props.type)
  ) {
    return bailout(
      input,
      'local/unsupported-target',
      `input type ${props.type} has no native text-entry control`
    )
  }
  // `style={{ width: expr, height: 10 }}`: the static members stay one
  // style object, and each dynamic member lowers like the direct prop of
  // its name
  let styleObjectStatic: Record<string, unknown> | null = null
  const styleMemberEntries: DynamicStyleEntry[] = []
  for (const entry of input.element.entries) {
    if (
      entry.kind !== 'prop' ||
      entry.name !== 'style' ||
      entry.value.kind !== 'object'
    ) {
      continue
    }
    styleObjectStatic = {}
    for (const member of entry.value.members) {
      if (member.value.kind === 'static') {
        styleObjectStatic[member.name] = member.value.value
        continue
      }
      if (!isStyleProp(member.name, component)) {
        return bailout(
          input,
          'local/dynamic-style-value',
          `Style prop ${member.name} could not be evaluated`,
          member.span
        )
      }
      styleMemberEntries.push({
        kind: 'prop',
        name: member.name,
        span: member.span,
        value: member.value,
        styleMember: true,
      })
    }
    if (Object.keys(styleObjectStatic).length === 0) styleObjectStatic = null
  }
  if (styleObjectStatic) props.style = styleObjectStatic
  const dynamicStyleEntries: DynamicStyleEntry[] = [
    ...input.element.entries.filter(
      (entry): entry is DynamicStyleEntry =>
        entry.kind === 'prop' &&
        (entry.value.kind === 'bailout' || entry.value.kind === 'conditional') &&
        isStyleProp(entry.name, component)
    ),
    ...styleMemberEntries,
  ]
  // both platforms: web needs runtime event mapping, and a flattened bare
  // RN View silently ignores onPress/onLongPress (ThestralUI wires press via
  // its responder system at runtime)
  {
    // DOM primitives (html.*) keep their own event contract (see
    // @thestralui/core/html events table) — only bail for thestralui components,
    // whose pointer handlers exist solely via usePointerEvents.
    // onLayout on web exists only through the runtime's
    // useElementLayout; a flattened div drops it. a flattened native
    // view reports layout itself.
    const needsRuntimeMapping = (name: string) =>
      runtimeEventProps.has(name) ||
      (platform === 'web' &&
        (name === 'onLayout' || (!component.domTag && name === 'onClick'))) ||
      (platform === 'native' && !component.domTag && nativePointerEventProps.has(name))
    const directRuntimeEvent = input.element.entries.find(
      (entry) => entry.kind === 'prop' && needsRuntimeMapping(entry.name)
    )
    const runtimeEvent =
      directRuntimeEvent?.kind === 'prop'
        ? directRuntimeEvent.name
        : Object.keys(props).find(needsRuntimeMapping)
    if (runtimeEvent) {
      return bailout(
        input,
        'local/unsupported-target',
        `${runtimeEvent} requires ThestralUI runtime event mapping`
      )
    }
  }
  return { ok: true, props, dynamicStyleEntries, styleObjectStatic, componentOnlyProp }
}
