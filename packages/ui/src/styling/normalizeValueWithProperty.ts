import { isWeb } from '../runtime/environment'
import { stylePropsAll, stylePropsUnitless } from './helpers'
import { normalizeValueWithProperty as normalize } from '../../../core/src/style/expand/normalize'

// the properties that take a unit: everything normalize can append `px` to.
// a Set beats a spread object here, which lands in dictionary mode and makes
// every lookup on this hot path a slow one
const unitfulProps = new Set(
  [...Object.keys(stylePropsAll), 'translateX', 'translateY'].filter(
    (key) =>
      key !== 'lineHeight' && !stylePropsUnitless[key as keyof typeof stylePropsUnitless]
  )
)

export function normalizeValueWithProperty(value: any, property = ''): any {
  return normalize(isWeb, unitfulProps, value, property)
}
