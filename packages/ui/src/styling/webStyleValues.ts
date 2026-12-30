import type { GetStyleState } from './types/types'
import type { Condition } from './styleCondition'
import { compositionRule } from '@thestralui/core/style/to-css/atomicRules'
import {
  type StyleObject,
  StyleObjectIdentifier,
  StyleObjectRules,
} from '@thestralui/core/style/to-css/types'
import { canGenerateCSS, type DirectAtomicState } from '../runtime/atomicSlotCache'
import { shouldInsertStyleRules, updateRules } from '../runtime/ports/styleOutput'
import { webTransform } from '@thestralui/core/style/to-css/values'
export { webFlex, webShadow } from '@thestralui/core/style/to-css/values'

function queueDirectStyle(state: GetStyleState, style: StyleObject, snapshot = false) {
  const identifier = style[StyleObjectIdentifier]
  if (!shouldInsertStyleRules(identifier)) return
  if (snapshot) style[StyleObjectRules] = style[StyleObjectRules].slice()
  updateRules(identifier, style[StyleObjectRules])
  state.flatRulesToInsert![identifier] = style
}

export function flushDirectStyles(state: GetStyleState, clear = false) {
  const direct = state as DirectAtomicState
  const atomics = direct.flatAtomics
  if (canGenerateCSS && atomics) {
    for (const style of atomics.values()) queueDirectStyle(state, style, true)
  }
  if (clear) direct.flatAtomics = undefined
}

export function addComposition(state: GetStyleState, property: 'translate' | 'scale') {
  if (!canGenerateCSS || state.classNames[property]) return
  const { identifier, rules, value } = compositionRule(property)
  queueDirectStyle(state, [property, value, identifier, undefined, rules])
  state.classNames[property] = identifier
}

export function writeWebTransform(
  state: GetStyleState,
  property: string,
  value: any,
  cursor: Condition | null,
  originalValue: unknown,
  contextOnly: boolean,
  emit: (
    state: GetStyleState,
    property: string,
    value: any,
    cursor: Condition | null,
    originalValue: unknown,
    contextOnly: boolean
  ) => void
) {
  webTransform(
    property,
    value,
    (target, targetValue) =>
      emit(state, target, targetValue, cursor, originalValue, contextOnly),
    (name) => addComposition(state, name)
  )
}
