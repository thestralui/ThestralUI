import { styleToCSS as applyShadows } from '../../../core/src/style/to-css/styleToCSS'
import { normalizeValueWithProperty } from './normalizeValueWithProperty'

export function styleToCSS(style: Record<string, any>) {
  applyShadows(style, normalizeValueWithProperty)
}
