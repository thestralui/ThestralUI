import { isVariable } from '../createVariable'
import { resolveVariableValue } from '../resolveVariableValue'
import {
  computeTextMetrics,
  type TextContext,
  type NativeTextMetrics,
} from '../../../../core/src/style/to-native/textMetrics'
export type { NativeTextMetrics } from '../../../../core/src/style/to-native/textMetrics'

export type AnimatedTextChannel = {
  fontSize: unknown
  driver: string
}

export type NativeTextContext = TextContext<AnimatedTextChannel>

export function resolveTextMetrics(
  style: Record<string, unknown>,
  lineHeight: unknown,
  parent?: NativeTextContext,
  isStatic = false,
  apply = true
): NativeTextMetrics {
  if (isVariable(lineHeight))
    lineHeight = resolveVariableValue('lineHeight', lineHeight, 'value')
  return computeTextMetrics(style, lineHeight, parent, isStatic, apply)
}
