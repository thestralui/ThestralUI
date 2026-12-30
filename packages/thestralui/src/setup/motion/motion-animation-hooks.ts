'use client'

import { createAnimations } from './motion/index'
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
  onMount,
} = createAnimations(animationPresets)
