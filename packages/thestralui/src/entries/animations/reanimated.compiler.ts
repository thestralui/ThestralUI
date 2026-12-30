import { animationPresets } from '@thestralui/ui/styling/motion/index'
import { createAnimations } from '@thestralui/reanimated/index.compiler'

export { createAnimations }
export const animations = createAnimations(animationPresets)
export const animationsReanimated = animations
