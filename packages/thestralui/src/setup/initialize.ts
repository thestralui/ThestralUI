import * as React from 'react'
import {
  getNativeStyleEngine,
  setNativeStyleEngine,
} from './styling/helpers/nativeStyleEngine'

export function initialize() {
  // this fixes various issues people run into (storybook, etc in discord)
  // React doesn't really tree shake so not much danger here...
  globalThis['React'] ||= React

  // for SSR
  if (typeof requestAnimationFrame === 'undefined') {
    globalThis['requestAnimationFrame'] = (typeof setImmediate === 'undefined'
      ? setTimeout
      : setImmediate) as unknown as typeof requestAnimationFrame
  }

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
