import type { easingToBezier, getTransitionForKey, resolveTransition, ResolvedTransition } from '@thestralui/core/motion/resolveTransition';
import type { AnimationDriver } from '@thestralui/contracts/motion/animation-driver';
import React from 'react';
type Transition = Parameters<typeof resolveTransition>[0];
interface Rules {
    useIsomorphicLayoutEffect: typeof React.useLayoutEffect;
    resolve(transition: Transition, state: 'enter' | 'exit' | 'default'): ResolvedTransition;
    easingToBezier: typeof easingToBezier;
    getTransitionForKey: typeof getTransitionForKey;
}
export declare function createAnimatedDriver<A>(animations: A, { resolve, getTransitionForKey, easingToBezier, useIsomorphicLayoutEffect }: Rules, nativeDriver?: boolean): AnimationDriver<A, unknown, Transition>;
export {};
//# sourceMappingURL=animated-driver.d.ts.map