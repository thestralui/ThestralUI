'use client'

import { animationPresets } from '@thestralui/ui/styling/motion/index'
import { createAnimations } from './css/extras'

export const {
  ResetPresence,
  useAnimations,
  usePresence,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
} = createAnimations(animationPresets)
