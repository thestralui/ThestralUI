import { styleToCSS as applyShadows } from '@thestralui/core/style/to-css/styleToCSS'
import { normalizeValueWithProperty } from './normalizeValueWithProperty'

export function styleToCSS(style: Record<string, any>) {
  applyShadows(style, normalizeValueWithProperty)
}
