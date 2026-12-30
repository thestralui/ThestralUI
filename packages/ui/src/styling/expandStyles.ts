import { isWeb } from '../runtime/environment'
import { normalizeShadow as webShadow } from '@thestralui/core/style/to-css/normalizeShadow'
import { fixStyles as applyDefaults } from '@thestralui/core/style/expand/borders'

let normalizeShadow = webShadow
export function bindShadow(host: typeof webShadow) {
  normalizeShadow = host
}

export function fixStyles(style: Record<string, any>) {
  applyDefaults(style, isWeb, normalizeShadow)
}
