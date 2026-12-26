'use client'

import { createAnimations } from '@thestralui/animations-css/extras'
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
