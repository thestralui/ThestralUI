import { isWeb } from '@thestralui/constants'
import { normalizeShadow } from './normalizeShadow'
import { fixStyles as applyDefaults } from './borderDefaults'

export function fixStyles(style: Record<string, any>) {
  applyDefaults(style, isWeb, normalizeShadow)
}
