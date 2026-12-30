import { easingToBezier, getTransitionForKey, resolveTransition, type ResolvedEntry, type ResolvedTransition, type AnimationsConfig } from '@thestralui/ui/styling/motion/index';
import { type AnimationDriverWithAnimatedNumbers } from '../../../entries/styling.js';
export type { easingToBezier, getTransitionForKey, resolveTransition, ResolvedEntry, ResolvedTransition, };
export type { TransitionConfig } from '@thestralui/reanimated/driver';
/**
 * Create a Reanimated-based animation driver for ThestralUI.
 *
 * It provides smooth spring and timing animations with full support for:
 * - Per-property animation configurations
 * - Exit animations with proper completion callbacks
 * - Dynamic theme value resolution
 * - Transform property animations
 * - avoidReRenders optimization for hover/press/focus states
 *
 * @example
 * ```tsx
 * const animations = createAnimations({
 *   fast: { duration: 200, bounce: 0.2 },
 *   slow: { type: 'timing', duration: 500, easing: 'ease-out' },
 * })
 * ```
 */
export declare function createAnimations<A extends AnimationsConfig>(animations: A): AnimationDriverWithAnimatedNumbers<A>;
//# sourceMappingURL=createAnimations.d.ts.map