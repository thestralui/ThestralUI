import { nonAnimatableStyleProps } from '../../styling/index'

// truly non-animatable CSS properties (discrete, keyword-based, no
// interpolation), from the same list the style emitter uses to promote base
// values to atomic classes. handing one of these to motion's animate() leaves
// its committed value stuck on the node after the style stops including it,
// because only the dontAnimate path clears removed styles. flexBasis is
// interpolable but applied discretely by driver choice.
export const disableAnimationProps: Set<string> = new Set<string>([
  ...Object.keys(nonAnimatableStyleProps),
  'flexBasis',
])
