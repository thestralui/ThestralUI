import { selectVariant } from '../../../core/src/style/resolve/selection'
import type { GetStyleState } from './types/types'
import { emitVariantStyle, walkConditionalValue } from './getSplitStyles'
import { isObj } from '../../../core/src/style/resolve/isObj'
import { type Condition, conditionExitFlag, conditionValue } from './styleCondition'
import { skipProps } from './skipProps'
import { styleOriginalValues } from '../runtime/styleOriginalValues'
import { normalizeValueWithProperty } from './normalizeValueWithProperty'
import { getDynamicEnv, isStyledDynamic } from './styledDynamic'

export function resolveVariantStyle(
  state: GetStyleState,
  variants: Record<string, any>,
  key: string,
  value: any,
  parentKey = key,
  parentCondition?: unknown
) {
  const definition = variants[key]
  // bare styled.dynamic<T>(): the prop is typed and consumed here; its style
  // comes from a component resolver reading it off props
  if (typeof definition !== 'function' && isStyledDynamic(definition)) {
    return
  }
  selectVariant(
    definition,
    value,
    process.env.THESTRALUI_TARGET === 'native',
    (sink) => walkConditionalValue(state, key, value, parentCondition, sink),
    (payload, condition) =>
      resolveSelection(state, variants, key, payload, parentKey, condition),
    parentCondition
  )
  // The exiting child still has its old props. Only the exit destinations
  // can come from the frozen selection, never its ordinary layout styles.
  const exit = state.styleProps.exitVariants
  if (exit && isObj(exit) && Object.hasOwn(exit, key) && exit[key] !== value) {
    resolveSelection(state, variants, key, exit[key], parentKey, parentCondition, true)
  }
}

function resolveSelection(
  state: GetStyleState,
  variants: Record<string, any>,
  key: string,
  value: any,
  parentKey: string,
  condition?: unknown,
  exitOnly = false
) {
  const definition = variants[key]
  let output
  if (isStyledDynamic(definition) && typeof definition === 'function') {
    // styled.dynamic(fn): pure function of the (per-clause) value + env
    output = definition(value, getDynamicEnv(state))
  } else if (definition && typeof definition === 'object' && value !== undefined) {
    output = definition[value]
  }
  if (!isObj(output)) return

  const originals = styleOriginalValues().get(output)
  for (const outputKey in output) {
    if (!state.styleProps.noSkip && outputKey in skipProps) continue
    const raw = output[outputKey]
    // A dynamic's static shape is allowed to use undefined values for
    // conditionals. They are absent, matching resolver output semantics, and
    // must not normalize into an "undefined" atomic rule.
    if (raw == null) continue
    const value = state.styleProps.noNormalize
      ? raw
      : normalizeValueWithProperty(
          raw,
          (state.conf.shorthands as Record<string, string | undefined>)[outputKey] ||
            outputKey
        )
    if (exitOnly) {
      walkConditionalValue(state, outputKey, value, condition, (payload, cursor) => {
        if (cursor && (cursor as Condition)[conditionValue] & conditionExitFlag) {
          emitVariantStyle(
            state,
            outputKey,
            payload,
            payload,
            cursor,
            parentKey === key && outputKey === key
          )
        }
      })
      continue
    }
    emitVariantStyle(
      state,
      outputKey,
      value,
      originals?.[outputKey] ?? raw,
      condition,
      parentKey === key && outputKey === key
    )
  }
}
