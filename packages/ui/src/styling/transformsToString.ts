import { transformsToString as stringify } from '@thestralui/core/style/expand/normalize'
import { normalizeValueWithProperty } from './normalizeValueWithProperty'

export function transformsToString(transforms: object[]) {
  return stringify(transforms, normalizeValueWithProperty)
}
