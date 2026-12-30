import { plainValueToPayload as toPayload } from '@thestralui/core/style/expand/payload'
import { stylePropsUnitless } from './units'

export const plainValueToPayload = (value: unknown, property: string) =>
  toPayload(value, property, stylePropsUnitless)
