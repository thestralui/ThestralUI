'use client'

import type { AnimationsConfig } from '@thestralui/ui/styling/motion/index'
import type { AnimationDriverWithAnimatedNumbers } from '../../styling/index'

import {
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
} from '@thestralui/web/motion/animated-number'
import { createAnimations as createCoreAnimations } from './createAnimations'

export * from '@thestralui/web/motion/animated-number'

export function createAnimations<A extends AnimationsConfig>(
  animations: A
): AnimationDriverWithAnimatedNumbers<A> {
  return {
    ...createCoreAnimations(animations),
    useAnimatedNumber,
    useAnimatedNumberReaction,
    useAnimatedNumberStyle,
    useAnimatedNumbersStyle,
  }
}
