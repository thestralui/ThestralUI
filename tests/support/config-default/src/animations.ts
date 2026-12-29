import { presets } from './presets'
import {
  ResetPresence,
  usePresence,
  useAnimations,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
} from './css-animation-hooks'

// Keep preset data available on the server and resolve the driver hooks on the client.
const driver: import('thestralui/styling').AnimationDriverWithAnimatedNumbers<
  typeof presets
> = {
  animations: presets,
  inputStyle: 'css',
  outputStyle: 'css',
  ResetPresence,
  usePresence,
  useAnimations,
  useAnimatedNumber,
  useAnimatedNumberReaction,
  useAnimatedNumberStyle,
  useAnimatedNumbersStyle,
}

export const animations = driver
