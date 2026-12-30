import { easingToBezier, getTransitionForKey, resolveTransition, styleKeysForProperty, type AnimationsConfig, type ResolvedEntry, type ResolvedTransition } from '@thestralui/ui/styling/motion/index';
import { type AnimationDriverWithAnimatedNumbers } from '../../styling/index.js';
export type { easingToBezier, getTransitionForKey, resolveTransition, styleKeysForProperty, ResolvedEntry, ResolvedTransition, };
type MotionHost = Pick<typeof import('@thestralui/motion'), 'createMotionDriver' | 'readMotionStyle' | 'useMotionValues'>;
export declare function setupMotion(host: MotionHost): void;
export declare function createAnimations<A extends AnimationsConfig>(animations: A): AnimationDriverWithAnimatedNumbers<A>;
//# sourceMappingURL=createAnimations.d.ts.map