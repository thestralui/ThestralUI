import type { AnimationDriver } from '../../../../contracts/src/motion/animation-driver'
import type { TransitionConfig } from './driver'

import { cloneAnimationValue } from './clone'

// Config evaluation reads normalized preset data and driver flags only. Keep this
// entry independent of the runtime, even when the native peer is unavailable.
const unavailable = (name: string) => () => {
  throw new Error(
    `@thestralui/animations-reanimated: ${name} ran during config evaluation. ` +
      `Only the compiler resolves this build, and it never renders or runs hooks. ` +
      `Reaching it from an app means the "thestralui-compiler" export condition is ` +
      `being applied outside the compiler's evaluation environment.`
  )
}

export function createAnimations<A extends Record<string, TransitionConfig>>(
  animationsConfig: A
): AnimationDriver<A> {
  // identical normalization to the real driver: default to spring, deep clone,
  // so the compiler reads back exactly the values an app would.
  const animations = {} as A
  for (const key in animationsConfig) {
    animations[key] = cloneAnimationValue({
      type: 'spring',
      ...animationsConfig[key],
    }) as A[typeof key]
  }

  return {
    needsCustomComponent: true,
    View: 'ReanimatedViewCompilerStub',
    Text: 'ReanimatedTextCompilerStub',
    inputStyle: 'value',
    outputStyle: 'inline',
    avoidReRenders: true,
    animations,
    usePresence: unavailable('usePresence'),
    ResetPresence: unavailable('ResetPresence'),
    useAnimatedNumber: unavailable('useAnimatedNumber'),
    useAnimatedNumberReaction: unavailable('useAnimatedNumberReaction'),
    useAnimatedNumberStyle: unavailable('useAnimatedNumberStyle'),
    useAnimatedNumbersStyle: unavailable('useAnimatedNumbersStyle'),
    useAnimations: unavailable('useAnimations'),
  } as unknown as AnimationDriver<A>
}
