'use client'

import { animationPresets } from '@thestralui/animation-helpers'
import { createAnimations } from '@thestralui/animations-css/extras'

export const {
  ResetPresence,
  useAnimations,
  usePresence,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
} = createAnimations(animationPresets)
