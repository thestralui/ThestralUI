import type { GetStyleState } from './types/types'
import type { Condition } from './styleCondition'
import { addComposition } from './getCSSStylesAtomic'
import { webTransform } from '../../../core/src/style/to-css/values'
export { webFlex, webShadow } from '../../../core/src/style/to-css/values'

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
