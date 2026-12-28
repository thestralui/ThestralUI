import { transformsToString as stringify } from './normalizeValue'
import { normalizeValueWithProperty } from './normalizeValueWithProperty'

export function transformsToString(transforms: object[]) {
  return stringify(transforms, normalizeValueWithProperty)
}
