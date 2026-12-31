import {
  resolveTransition,
  toCSSTransition,
} from '@thestralui/core/motion/resolveTransition'
import { currentRuntime } from '@thestralui/ui/runtime/runtime'
import { getConfigRevisionState } from '@thestralui/ui/styling/configRevisionState'
import type { ThestralUIInternalConfig } from '@thestralui/ui/styling/types/types'
import { setTransitionResolver } from '@thestralui/ui/runtime/transitionResolver'

// Parse transition props only when the app creates an animation driver.
export function installTransitionResolver() {
  setTransitionResolver({
    resolve(value, options) {
      const config = currentRuntime<ThestralUIInternalConfig>()?.config
      // Object transitions are editable. Cache only strings and keep each
      // driver's presets separate, even if two drivers use the same names.
      if (!config || typeof value !== 'string') return resolveTransition(value, options)
      const state = getConfigRevisionState(config)
      if (!state) return resolveTransition(value, options)
      const drivers = (state.transitions ??= new WeakMap())
      const key = options.animations ?? config
      let cache = drivers.get(key)
      if (!cache) drivers.set(key, (cache = new Map()))
      let result = cache.get(value)
      if (!result) cache.set(value, (result = resolveTransition(value, options)))
      return result
    },
    toCSS: toCSSTransition,
  })
}
