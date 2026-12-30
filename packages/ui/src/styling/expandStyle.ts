import { isWeb } from '../runtime/environment'
import { getStyleCompat, type StyleCompat } from './config'
import type { PropMappedValue } from './types/types'
import { expandStyle as expand } from '@thestralui/core/style/expand/values'
export { nativeShorthandLogicals } from '@thestralui/core/style/expand/values'

export function expandStyle(
  key: string,
  value: any,
  styleCompat: StyleCompat = getStyleCompat()
): PropMappedValue {
  return expand(key, value, styleCompat, process.env.THESTRALUI_TARGET, isWeb)
}
