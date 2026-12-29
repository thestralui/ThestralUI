import { plainValueToPayload as toPayload } from '../../../../core/src/style/expand/payload'
import { stylePropsUnitless } from './units'

export const plainValueToPayload = (value: unknown, property: string) =>
  toPayload(value, property, stylePropsUnitless)
