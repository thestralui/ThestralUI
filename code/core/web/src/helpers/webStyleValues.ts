import type { GetStyleState } from '../types'
import type { Condition } from './styleCondition'
import { addComposition } from './getCSSStylesAtomic'

function shadowUnit(value: any) {
  return typeof value === 'number' ? value + 'px' : value || '0px'
}
export function webShadow(
  offset: { width?: number; height?: number } | undefined,
  radius: any,
  color: string
) {
  return `${shadowUnit(offset?.width)} ${shadowUnit(offset?.height)} ${shadowUnit(radius)} ${color}`
}

export function webFlex(value: number, compat: string | undefined) {
  return value === -1
    ? '0 auto'
    : compat === 'legacy'
      ? `${value} auto`
      : compat && compat !== 'web'
        ? value > 0
          ? `${value} 0 0`
          : `0 ${-value} auto`
        : value < 0
          ? value
          : `${value} 0px`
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
  const targets =
    property === 'scale'
      ? ['--t-scale-x', '--t-scale-y']
      : [
          property === 'x'
            ? '--t-x'
            : property === 'y'
              ? '--t-y'
              : property === 'scaleX'
                ? '--t-scale-x'
                : property === 'scaleY'
                  ? '--t-scale-y'
                  : 'rotate',
        ]
  for (const target of targets) {
    let targetValue = value
    if (typeof targetValue === 'number') {
      if (target === '--t-x' || target === '--t-y') targetValue = `${targetValue}px`
      else if (target === 'rotate') targetValue = `${targetValue}deg`
    }
    emit(state, target, targetValue, cursor, originalValue, contextOnly)
    if (target === '--t-x' || target === '--t-y') addComposition(state, 'translate')
    else if (target.startsWith('--t-scale')) addComposition(state, 'scale')
  }
}
