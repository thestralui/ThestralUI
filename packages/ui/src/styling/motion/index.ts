export { animationPresets } from './presets'

export {
  canonicalTransitionProperty,
  isTransformProperty,
  styleKeysForProperty,
} from '@thestralui/core/motion/propertyNames'

export {
  getTransitionResolver,
  setTransitionResolver,
  type TransitionResolver,
} from '../../runtime/transitionResolver'

export {
  easingToBezier,
  entryToCSS,
  forAnimationState,
  getMaxDurationMs,
  getSettleMs,
  getTransitionForKey,
  hasTransition,
  presetToTiming,
  resolveTransition,
  toCSSTransition,
} from '@thestralui/core/motion/resolveTransition'

export type {
  DriverTiming,
  ResolvedEntry,
  ResolvedTransition,
  ResolveTransitionOptions,
} from '@thestralui/core/motion/resolveTransition'

export type {
  AnimationConfig,
  AnimationsConfig,
  PresetConfig,
  TransitionPropInput,
} from './types'
