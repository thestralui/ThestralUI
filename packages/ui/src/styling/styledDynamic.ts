import {
  hasDynamicMarker,
  dynamicEnvironment,
} from '../../../core/src/style/resolve/dynamic'
import { getSetting } from './config'
import { getStyleFonts } from './typography/styleFonts'
import { getVariableValue } from './createVariable'
import { defaultSizing } from './resolveSizing'
import type {
  GetStyleState,
  StyledDynamic,
  StyledDynamicEnv,
  StyledDynamicFn,
  StyledDynamicProp,
} from './types/types'
import { styledDynamicSymbol } from './types/types'

const isProd = process.env.NODE_ENV === 'production'

export function isStyledDynamic(value: unknown): value is StyledDynamic {
  return hasDynamicMarker(value, styledDynamicSymbol)
}

const bareStyledDynamic: StyledDynamicProp = { [styledDynamicSymbol]: true }

// Diagnose statically evident dynamic keys without evaluating the callback or
// temporarily silencing application warnings. Opaque bodies are checked by the compiler.
function validateDynamicShape(fn: Function) {
  const body = Function.prototype.toString.call(fn)
  const name = /^(?:function\s*\w*\s*)?\(?\s*([A-Za-z_$][\w$]*)/.exec(body)?.[1]
  if (!name) return
  const input = name.replaceAll('$', '\\$')
  const reasons = [
    new RegExp('\\.\\.\\.\\s*' + input + '\\b').test(body)
      ? 'a spread from a dynamic input'
      : '',
    new RegExp('\\[[^\\]]*\\b' + input + '\\b[^\\]]*\\]\\s*:').test(body)
      ? 'a computed key from a dynamic input'
      : '',
  ].filter(Boolean)
  if (reasons.length)
    console.warn(
      `[thestralui] styled.dynamic${fn.name ? ` (${fn.name})` : ''} returned ${reasons.join(' and ')} during its development shape check. Dynamic style bodies require static object keys for extraction; this definition will deopt instead.`
    )
}

/**
 * `styled.dynamic<T>()` declares a typed variant prop that is consumed by
 * styling (given style by a component `.resolve`). `styled.dynamic<T>(fn)`
 * maps the value to a style fragment; it is invoked per clause payload so
 * responsive/conditional values work, and the branded function stays callable
 * inside other dynamics or resolvers.
 */
export function styledDynamic<Val>(): StyledDynamicProp<Val>
export function styledDynamic<Val>(
  fn: (value: Val, env: StyledDynamicEnv) => Record<string, any> | null | undefined
): StyledDynamicFn<Val>
export function styledDynamic(fn?: any) {
  if (!fn) return bareStyledDynamic
  if (!isProd && process.env.NODE_ENV === 'development') validateDynamicShape(fn)
  fn[styledDynamicSymbol] = true
  return fn
}

/**
 * the env for `styled.dynamic` callbacks and `.resolve` resolvers: tokens,
 * theme, fonts, sizing, and the active font. Built once per style pass.
 */
export function getDynamicEnv(styleState: GetStyleState): StyledDynamicEnv {
  const cached = (styleState as any).flatDynamicEnv
  if (cached) return cached

  const next = dynamicEnvironment(
    styleState,
    getStyleFonts(styleState),
    defaultSizing,
    getVariableValue,
    () => getSetting('defaultFont'),
    () => {
      styleState.readRuntimeTextScale = true
    }
  ) as StyledDynamicEnv
  return ((styleState as any).flatDynamicEnv = next)
}
