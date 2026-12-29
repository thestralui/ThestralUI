import { createAnimations } from '../../setup/motion/react-native/index'
import { animationPresets } from '@thestralui/ui/styling/motion/index'

export const animationsReactNative = createAnimations(animationPresets)

export const animations = animationsReactNative

export * from '../../setup/motion/react-native/index'
