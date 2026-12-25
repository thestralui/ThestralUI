'use client'

import { createAnimations } from '@thestralui/animations-motion'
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
  onMount,
} = createAnimations(animationPresets)
