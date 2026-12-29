'use client'

import { createAnimations } from 'thestralui/animations/css'
import { presets } from './presets'

export const {
  ResetPresence,
  usePresence,
  useAnimations,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
} = createAnimations(presets)
