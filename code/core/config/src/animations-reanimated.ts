import { animationPresets } from '@thestralui/animation-helpers'
import {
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
} from './reanimated-animation-hooks'

// Keep preset data available on the server and resolve the driver hooks on the client.
const driver: import('@thestralui/web').AnimationDriverWithAnimatedNumbers<
  typeof animationPresets
> = {
  animations: animationPresets,
  avoidReRenders: true,
  needsCustomComponent: true,
  inputStyle: 'value',
  outputStyle: 'inline',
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
}

export const animationsReanimated = driver
export const animations = driver
