import type {
  AnimationDriverLike,
  ComponentContextI,
  ThestralUIInternalConfig,
} from '../types/types'

function isAnimationDriver(value: unknown): value is AnimationDriverLike {
  if (typeof value !== 'object' || value === null) return false
  if ('isStub' in value && value.isStub === true) return true
  return 'useAnimations' in value && typeof value.useAnimations === 'function'
}

/**
 * Resolves a value that might be an animation driver or a multi-driver config
 * object like { default: motionDriver, css: cssDriver } into a driver.
 */
export function resolveAnimationDriver(
  driver: AnimationDriverLike | Record<string, AnimationDriverLike> | null | undefined
): AnimationDriverLike | null {
  if (!driver) return null
  // valid driver, including an explicit unsupported stub
  if (isAnimationDriver(driver)) {
    return driver
  }
  // multi-driver object - extract default
  if ('default' in driver && isAnimationDriver(driver.default)) {
    return driver.default
  }
  return null
}

export function selectAnimationDriver(
  props: { animatedBy?: string | null },
  config: ThestralUIInternalConfig,
  componentContext: ComponentContextI
): AnimationDriverLike | null {
  if (props.animatedBy && config) {
    // check animationDrivers for multi-driver config
    if (config.animationDrivers) {
      return (
        props.animatedBy in config.animationDrivers
          ? config.animationDrivers[props.animatedBy]
          : config.animations
      ) as AnimationDriverLike | null
    }
    // single driver config - only 'default' makes sense
    return props.animatedBy === 'default'
      ? (config.animations as AnimationDriverLike)
      : null
  }
  return (componentContext.animationDriver ??
    config?.animations ??
    null) as AnimationDriverLike | null
}
