import type { resolveTransition, entryToCSS, getMaxDurationMs, hasTransition, toCSSTransition, ResolvedTransition } from '@thestralui/core/motion/resolveTransition';
import type { AnimationDriver } from '@thestralui/contracts/motion/animation-driver';
import React from 'react';
type Transition = Parameters<typeof resolveTransition>[0];
interface Rules {
    useIsomorphicLayoutEffect: typeof React.useLayoutEffect;
    resolve(transition: Transition, state: 'enter' | 'exit' | 'default'): ResolvedTransition;
    entryToCSS: typeof entryToCSS;
    getMaxDurationMs: typeof getMaxDurationMs;
    hasTransition: typeof hasTransition;
    toCSSTransition: typeof toCSSTransition;
    transformsToString(transforms: object[]): string;
}
export declare function createCSSDriver<A>(animations: A, { resolve, useIsomorphicLayoutEffect, entryToCSS, getMaxDurationMs, hasTransition, toCSSTransition, transformsToString, }: Rules): AnimationDriver<A, HTMLElement, Transition>;
export {};
//# sourceMappingURL=css-driver.d.ts.map