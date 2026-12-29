import type { GetStyleState } from './types/types'
import { getConfigRevisionState } from './configRevisionState'
import { mediaKeyMatch } from './media/mediaState'
import { warnOnce } from '../runtime/warnOnce'
import {
  appendConditionCSS,
  createCondition,
  type Condition,
  resolveConditionText as resolveText,
  setConditionUnresolved as markUnresolved,
  commitCondition as commit,
} from '../../../core/src/style/resolve/conditions'
export {
  type Condition,
  conditionValue,
  conditionKey,
  conditionSelector,
  conditionTheme,
  conditionWrappers,
  conditionExitFlag,
  conditionResolvedFlag,
  conditionPlatformPseudoFlag,
} from '../../../core/src/style/resolve/conditions'

const isProd = process.env.NODE_ENV === 'production'

type DirectState = GetStyleState & {
  flatConditions?: Map<string, Condition>
  flatConditionsClassed?: boolean
}

function warnGroup(containerName: string, size: string) {
  warnOnce(
    `group-container:${containerName}`,
    `@${size}/${containerName}: targets group="${containerName}", but groups no longer establish query containers. Add container="${containerName}" to that group.`
  )
}

const inputs = {
  resolve: (state: GetStyleState, authored: string) =>
    getConfigRevisionState(state.conf).resolveCondition(authored),
  mediaKeyMatch,
  get native() {
    return process.env.THESTRALUI_TARGET === 'native'
  },
  get css() {
    return process.env.THESTRALUI_TARGET === 'web' &&
      process.env.THESTRALUI_RUNTIME !== 'island'
      ? appendConditionCSS
      : undefined
  },
  get debug() {
    return !isProd && process.env.NODE_ENV !== 'production'
  },
  get warnGroup() {
    return !isProd && process.env.NODE_ENV === 'development' ? warnGroup : undefined
  },
}

export function setConditionUnresolved(condition: Condition, name = '') {
  markUnresolved(condition, inputs.debug, name)
}

export function commitCondition(condition: Condition) {
  return commit(
    condition,
    !isProd && process.env.NODE_ENV !== 'production'
      ? (depth, key) => {
          throw new Error(
            `a flat value clause supports at most 5 non-platform conditions; received ${depth} in "${key}:"`
          )
        }
      : undefined
  )
}

function resolveConditionText(state: GetStyleState, condition: Condition, text: string) {
  resolveText(inputs, state, condition, text)
}

export function conditionFromKey(
  state: GetStyleState,
  key: string,
  parent?: Condition | null
) {
  if (!key) return createCondition(parent)
  let cache: Map<string, Condition> | undefined
  if (!parent) {
    // one element's props name the same conditions over and over (`web:` and
    // `hover:` on width, height, margin, background...). a committed condition
    // is immutable and reads only pass-fixed state, so resolve each key once.
    // shouldDoClasses can flip mid-pass and changes what gets built, so it
    // scopes the cache.
    const direct = state as DirectState
    cache = direct.flatConditions
    if (
      cache === undefined ||
      direct.flatConditionsClassed !== state.flatShouldDoClasses
    ) {
      cache = direct.flatConditions = new Map()
      direct.flatConditionsClassed = state.flatShouldDoClasses
    }
    const known = cache.get(key)
    if (known !== undefined) return known
  }
  const condition = createCondition(parent)
  resolveConditionText(state, condition, key)
  commitCondition(condition)
  cache?.set(key, condition)
  return condition
}

// does this object's first key open a resolvable modifier chain, or does it
// name a `default`? the probe resolves through a scratch cursor and the
// caller's own enumeration does the contribution.
export function classifyConditionalObject(
  value: Record<string, any>,
  state: GetStyleState | null,
  isChain?: (chain: string) => boolean,
  firstCondition?: Condition
): number {
  if ('default' in value) return -1
  const key = Object.keys(value)[0]
  if (key) {
    if (!state) return isChain?.(key) ? 1 : 0
    const condition = firstCondition || createCondition()
    resolveConditionText(state, condition, key)
    return commitCondition(condition)
  }
  return 0
}
