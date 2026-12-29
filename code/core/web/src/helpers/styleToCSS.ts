import { styleToCSS as applyShadows } from './cssShadows'
import { normalizeValueWithProperty } from './normalizeValueWithProperty'

export function styleToCSS(style: Record<string, any>) {
  applyShadows(style, normalizeValueWithProperty)
}
