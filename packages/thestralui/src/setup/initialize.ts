import '@thestralui/polyfill-dev'

import * as React from 'react'
import { getNativeStyleEngine, setNativeStyleEngine } from '@thestralui/core'

// this fixes various issues people run into (storybook, etc in discord)
// React doesn't really tree shake so not much danger here...
globalThis['React'] ||= React

// for SSR
if (typeof requestAnimationFrame === 'undefined') {
  globalThis['requestAnimationFrame'] =
    typeof setImmediate === 'undefined' ? setTimeout : setImmediate
}

if (process.env.THESTRALUI_TARGET === 'native' && !getNativeStyleEngine()) {
  let registry: typeof import('@thestralui/native-registry') | undefined
  try {
    registry = require('@thestralui/native-registry')
  } catch {
    // Native test hosts and apps can load this entry without a linked registry.
  }
  if (registry?.isAvailable()) setNativeStyleEngine(registry)
}
