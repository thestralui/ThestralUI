'use client'

import { createAnimations } from '@thestralui/animations-reanimated'
import { animationPresets } from '@thestralui/animation-helpers'

export const {
  ResetPresence,
  usePresence,
  useAnimations,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
  View,
  Text,
  createAnimatedComponent,
  useTextMetrics,
} = createAnimations(animationPresets)
