import { isWeb } from '../runtime/environment'
import { normalizeShadow } from '../../../core/src/style/to-css/normalizeShadow'
import { fixStyles as applyDefaults } from '../../../core/src/style/expand/borders'

export function fixStyles(style: Record<string, any>) {
  applyDefaults(style, isWeb, normalizeShadow)
}
