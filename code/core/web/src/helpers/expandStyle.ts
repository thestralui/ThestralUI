import { isWeb } from '@thestralui/constants'
import { getStyleCompat, type StyleCompat } from '../config'
import type { PropMappedValue } from '../types'
import { expandStyle as expand } from './expandValues'
export { nativeShorthandLogicals } from './expandValues'

export function expandStyle(
  key: string,
  value: any,
  styleCompat: StyleCompat = getStyleCompat()
): PropMappedValue {
  return expand(key, value, styleCompat, process.env.THESTRALUI_TARGET, isWeb)
}
