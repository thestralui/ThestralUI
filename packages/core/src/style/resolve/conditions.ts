import { webPressTarget } from '../to-css/webPressTarget'
export type ConditionModifier = [
  name: string,
  kind: number,
  rank: number,
  selectorOrQuery?: string,
  groupOrSize?: string,
  containerName?: string,
  platformActive?: boolean,
]

type Pseudo = {
  hover?: boolean
  press?: boolean
  focus?: boolean
  focusVisible?: boolean
  focusWithin?: boolean
  pressIn?: boolean
  disabled?: boolean
}
type Layout = { width: number; height: number }
type Group = { pseudo?: Pseudo; media?: Record<string, boolean>; layout?: Layout }
type ComponentState = Pseudo & {
  group?: Record<string, Group>
  unmounted?: boolean | 'should-enter'
}
type ConditionState = {
  componentState: ComponentState
  flatShouldDoClasses?: boolean
  flatMediaState?: Record<string, boolean | undefined>
  flatMediaKeys?: Set<string>
  flatThemeName?: string
  flatGroupContext?: Record<string, { state: Group }> | null
  flatGroupKeys?: Set<string>
  flatGroupMedia?: Set<string>
  flatStateKeys?: Set<string>
  staticConfig: { ownsNativePress?: string }
  props: Record<string, any>
  viewProps: Record<string, any>
  styleProps: { isExiting?: boolean }
}
type ConditionInputs<State> = {
  resolve: (state: State, authored: string) => ConditionModifier | null
  mediaKeyMatch: (key: string, bounds: Layout) => boolean
  native: boolean
  css: boolean
  debug: boolean
  warnOnce?: (key: string, message: string) => void
}
/**
 * Fold one contribution into whatever a frontend already collected for the same
 * property. A value already present becomes the `default` arm, so
 * `ring-2 hover:ring-4` reads as `{ default, hover }`, and a later unconditional
 * `ring-8` restates that `default` without dropping the `hover` arm.
 *
 * Both class-walk sinks use this: the one in `getSplitStyles` and the one the
 * Tailwind frontend runs when it composes a class string statically.
 */
export function mergeFrontendCondition(
  previous: unknown,
  value: unknown,
  condition: string | undefined
): unknown {
  const merged =
    previous !== null && typeof previous === 'object' && !Array.isArray(previous)
  if (condition === undefined) {
    return merged ? { ...(previous as Record<string, unknown>), default: value } : value
  }
  if (merged) {
    return { ...(previous as Record<string, unknown>), [condition]: value }
  }
  return previous === undefined
    ? { [condition]: value }
    : { default: previous, [condition]: value }
}

export type Condition = [
  value: number,
  platformRank: number,
  key: string,
  selector: string,
  theme: string,
  wrappers: string[],
  atoms: string[],
  ranks: number[],
] & { problem?: string }

export const conditionValue = 0
const conditionPlatform = 1
export const conditionKey = 2
export const conditionSelector = 3
export const conditionTheme = 4
export const conditionWrappers = 5
const conditionAtoms = 6
const conditionRanks = 7

export const conditionExitFlag = 8
export const conditionResolvedFlag = 16
export const conditionPlatformPseudoFlag = 32

export function createCondition(parent?: Condition | null): Condition {
  return parent
    ? [
        parent[conditionValue] & 63,
        parent[conditionPlatform],
        '',
        parent[conditionSelector],
        parent[conditionTheme],
        parent[conditionWrappers].slice(),
        parent[conditionAtoms].slice(),
        parent[conditionRanks].slice(),
      ]
    : [19, 0, '', '', '', [], [], []]
}

export function setConditionUnresolved(condition: Condition, debug: boolean, name = '') {
  condition[conditionValue] &= ~conditionResolvedFlag
  if (debug) condition.problem ||= name
}

function appendConditionWrapper(condition: Condition, wrapper: string) {
  const wrappers = condition[conditionWrappers]
  if (!wrappers.includes(wrapper)) wrappers.push(wrapper)
}

function resolveConditionModifier<State extends ConditionState>(
  inputs: ConditionInputs<State>,
  state: State,
  condition: Condition,
  authored: string
) {
  const modifier = inputs.resolve(state, authored)
  if (!modifier) {
    setConditionUnresolved(condition, inputs.debug, authored)
    return
  }
  const [name, kind, rank] = modifier

  const atoms = condition[conditionAtoms]
  if (atoms.includes(name)) return
  atoms.push(name)

  if (kind === 3) {
    condition[conditionPlatform] = Math.max(condition[conditionPlatform], rank)
    if (!modifier[6]) {
      condition[conditionValue] &= ~3
    }
    return
  }

  const precedence =
    kind === 2
      ? 1 + Math.min(rank, 63)
      : kind === 6
        ? 65 + Math.min(rank, 63)
        : kind === 4
          ? 129
          : kind === 5
            ? 161 + rank
            : 225 + rank
  const ranks = condition[conditionRanks]
  ranks.push(precedence)

  const buildCSS = inputs.css && state.flatShouldDoClasses
  if (kind === 2) {
    const query = modifier[3]
    if (!query) return setConditionUnresolved(condition, inputs.debug, name)
    if (buildCSS) appendConditionWrapper(condition, `@media ${query}`)
    if (!state.flatMediaState?.[name]) condition[conditionValue] &= ~1
    ;(state.flatMediaKeys ||= new Set()).add(name)
    return
  }
  if (kind === 4) {
    if (inputs.native) condition[conditionTheme] = name
    if (buildCSS) {
      condition[conditionSelector] += `:where(.t_${name}, .t_${name} *)`
      // A nested scheme starts a new boundary, even if a matching scheme
      // exists further up the document.
      if (name === 'light' || name === 'dark') {
        const opposite = name === 'light' ? 'dark' : 'light'
        appendConditionWrapper(condition, `@scope (.t_${name}) to (.t_${opposite})`)
      }
    }
    if (
      state.flatThemeName !== name &&
      state.flatThemeName?.startsWith(`${name}_`) !== true
    ) {
      condition[conditionValue] &= ~1
    }
    return
  }
  if (kind === 6) {
    const size = modifier[4]!
    const containerName = modifier[5]!
    const groupName = `@${containerName}`
    if (buildCSS) {
      const query = modifier[3]
      appendConditionWrapper(
        condition,
        containerName ? `@container ${containerName} ${query}` : `@container ${query}`
      )
    }
    const component = state.componentState.group?.[groupName]
    const context = state.flatGroupContext?.[groupName]
    if (
      inputs.warnOnce &&
      containerName &&
      !component &&
      !context &&
      state.flatGroupContext?.[containerName]
    ) {
      inputs.warnOnce(
        `group-container:${containerName}`,
        `@${size}/${containerName}: targets group="${containerName}", but groups no longer establish query containers. Add container="${containerName}" to that group.`
      )
    }
    const match = component?.media?.[size]
    if (
      !(
        match ??
        (context?.state.layout && inputs.mediaKeyMatch(size, context.state.layout))
      )
    ) {
      condition[conditionValue] &= ~1
    }
    ;(state.flatGroupKeys ||= new Set()).add(groupName)
    ;(state.flatGroupMedia ||= new Set()).add(size)
    return
  }

  const selector = modifier[3]!
  if (
    inputs.native &&
    name === 'press' &&
    state.staticConfig.ownsNativePress &&
    state.props[state.staticConfig.ownsNativePress]
  ) {
    condition[conditionValue] &= ~3
    return
  }
  if (kind === 5) {
    const groupName = modifier[4]!
    const component = state.componentState.group?.[groupName]
    const context = state.flatGroupContext?.[groupName]
    const active = (component?.pseudo ?? context?.state.pseudo)?.[
      (rank === 1
        ? 'focusWithin'
        : rank === 3
          ? 'focusVisible'
          : modifier[5]) as keyof NonNullable<NonNullable<typeof component>['pseudo']>
    ]
    if (!active) condition[conditionValue] &= ~1
    if (buildCSS) {
      // Keep CSS state local to the nearest group of this name. A portal can
      // match through its React subscription even when the DOM chain ends.
      // Both branches have zero specificity so a later clause still wins.
      const group = `.t_group_${groupName}`
      const owner = `${group}${selector}`
      const blocked = `${owner} ${group}:not(${selector}) *`
      const marker = `[data-t-group-state~="${name}"]`
      condition[conditionSelector] +=
        `:is(:where(${owner} *):where(:not(${blocked})),:where(${marker}))`
      if (active && context) {
        const current = state.viewProps['data-t-group-state']
        state.viewProps['data-t-group-state'] = current ? `${current} ${name}` : name
      }
    }
    ;(state.flatGroupKeys ||= new Set()).add(groupName)
  } else {
    if (rank === 0 || rank === 2 || rank === 4) {
      condition[conditionValue] |= conditionPlatformPseudoFlag
    } else if (rank === 6) {
      condition[conditionValue] |= 4
    } else if (rank === 7) {
      condition[conditionValue] |= conditionExitFlag
    }
    if (buildCSS) {
      condition[conditionSelector] +=
        `:where(${selector}${selector[0] === '.' ? `, ${selector} *` : ''})`
      if (name === 'hover' || name === 'press') {
        condition[conditionSelector] += ':where(:not(:disabled,[aria-disabled=true]))'
      }
      // Browsers propagate :active through ancestors, including a panel
      // that did not receive the press. Keep the ownership check separate
      // from the state selector and give it zero specificity as well.
      if (name === 'press') {
        condition[conditionSelector] += `:where(:not(:has(${webPressTarget}:active)))`
      }
    }
    const component = state.componentState
    const active =
      rank === 1
        ? component.focusWithin
        : rank === 3
          ? component.focusVisible
          : rank === 4
            ? component.press || component.pressIn
            : rank === 5
              ? component.disabled || state.props.disabled
              : rank === 6
                ? component.unmounted
                : rank === 7
                  ? state.styleProps.isExiting
                  : component[name as keyof typeof component]
    if (!active) condition[conditionValue] &= ~1
    if (selector[0] === ':') (state.flatStateKeys ||= new Set()).add(name)
  }
  if (rank === 0 && buildCSS) {
    appendConditionWrapper(condition, '@media (hover: hover)')
  }
}

/** resolve a colon-joined condition text (an object key) into the cursor */
export function resolveConditionText<State extends ConditionState>(
  inputs: ConditionInputs<State>,
  state: State,
  condition: Condition,
  text: string
) {
  let start = 0
  for (let index = 0; index <= text.length; index++) {
    if (index !== text.length && text.charCodeAt(index) !== 58) continue
    if (index === start) {
      setConditionUnresolved(condition, inputs.debug)
      return
    }
    if (!(condition[conditionValue] & conditionResolvedFlag)) return
    resolveConditionModifier(inputs, state, condition, text.slice(start, index))
    start = index + 1
  }
}

/** pack the accumulated cursor into the condition number, enforcing depth */
export function commitCondition(condition: Condition, debug: boolean): number {
  if (!(condition[conditionValue] & conditionResolvedFlag)) {
    condition[conditionValue] = 0
    return 0
  }
  const atoms = condition[conditionAtoms]
  condition[conditionKey] = atoms.sort().join(':')
  const ranks = condition[conditionRanks]
  ranks.sort((a, b) => b - a)
  const depth = ranks.length
  if (depth > 5) {
    if (debug) {
      throw new Error(
        `a flat value clause supports at most 5 non-platform conditions; received ${depth} in "${condition[conditionKey]}:"`
      )
    }
    return 0
  }
  let precedence = condition[conditionPlatform] * 6 + depth
  for (let index = 0; index < 5; index++) {
    precedence = precedence * 256 + (ranks[index] || 0)
  }
  const value = precedence * 256 + condition[conditionValue]
  condition[conditionValue] = value
  return value
}
