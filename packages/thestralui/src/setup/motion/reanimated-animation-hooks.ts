'use client'

import { createAnimations } from './reanimated/index'
import { animationPresets } from '@thestralui/ui/styling/motion/index'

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
