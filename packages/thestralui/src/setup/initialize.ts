import {
  getNativeStyleEngine,
  setNativeStyleEngine,
} from './styling/helpers/nativeStyleEngine'

export function initialize() {
  if (process.env.THESTRALUI_TARGET === 'native' && !getNativeStyleEngine()) {
    let registry: typeof import('@thestralui/nitro-style-engine') | undefined
    try {
      registry = require('@thestralui/nitro-style-engine')
    } catch {
      // Native test hosts and apps can load this entry without a linked registry.
    }
    if (registry?.isAvailable()) setNativeStyleEngine(registry)
  }
}
