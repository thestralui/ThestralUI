import { isWeb } from '../runtime/environment'
import { normalizeShadow } from '@thestralui/core/style/to-css/normalizeShadow'
import { fixStyles as applyDefaults } from '@thestralui/core/style/expand/borders'

export function fixStyles(style: Record<string, any>) {
  applyDefaults(style, isWeb, normalizeShadow)
}
