import {
  animationPresets,
  type AnimationsConfig,
} from '@thestralui/ui/styling/motion/index'
import type { CreateAnimationsOptions } from '../../setup/motion/react-native/types'

// Animated accepts the presets verbatim. Static evaluation needs its flags and
// driver identity, without importing the device renderer or invoking any hooks.
export function createAnimations<A extends AnimationsConfig>(
  animations: A,
  _options?: CreateAnimationsOptions
) {
  return {
    animations,
    needsCustomComponent: true,
    inputStyle: 'value',
    outputStyle: 'inline',
    avoidReRenders: true,
    useAnimations() {
      throw new Error('thestralui/animations/rn cannot render during config evaluation')
    },
  } as const
}

export const animationsReactNative: ReturnType<
  typeof createAnimations<typeof animationPresets>
> = createAnimations(animationPresets)
export { animationsReactNative as animations }
