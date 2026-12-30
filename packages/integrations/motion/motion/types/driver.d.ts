import type { easingToBezier, getTransitionForKey, resolveTransition, ResolvedTransition } from '@thestralui/core/motion/resolveTransition';
import type { styleKeysForProperty } from '@thestralui/core/motion/propertyNames';
import type { AnimationDriver, AnimationSnapshot, UniversalAnimatedNumber, UseAnimatedNumberReaction } from '@thestralui/contracts/motion/animation-driver';
import type { Frames } from '@thestralui/contracts/environment/frames';
import { type MotionValue, useAnimate } from 'motion/react';
import React from 'react';
type MotionAnimatedNumber = MotionValue<number>;
export type MotionAnimatedNumberStyle = {
    getStyle: (...args: any[]) => Record<string, unknown>;
    motionValue?: MotionValue<number>;
    motionValues?: MotionValue<number>[];
};
type Transition = Parameters<typeof resolveTransition>[0];
type MotionSnapshot = AnimationSnapshot<Element, Transition> & {
    noClass?: boolean;
};
type AnimatedNumber = UniversalAnimatedNumber<MotionAnimatedNumber>;
interface Rules {
    useIsomorphicLayoutEffect: typeof React.useLayoutEffect;
    useHydrating(): boolean;
    normalizeValueWithProperty(value: unknown, property: string): any;
    disableAnimationProps: ReadonlySet<string>;
    resolve(transition: Transition, state: 'enter' | 'exit' | 'default'): ResolvedTransition;
    easingToBezier: typeof easingToBezier;
    getTransitionForKey: typeof getTransitionForKey;
    hasTransition(resolved: ResolvedTransition): boolean;
    styleKeysForProperty: typeof styleKeysForProperty;
}
interface MotionDriver<A> extends AnimationDriver<A, Element, Transition> {
    useAnimations(input: MotionSnapshot): ReturnType<AnimationDriver<A, Element, Transition>['useAnimations']>;
    useAnimatedNumber(initial: number): AnimatedNumber;
    useAnimatedNumberStyle(value: AnimatedNumber, getStyle: (current: number) => Record<string, unknown>): MotionAnimatedNumberStyle;
    useAnimatedNumbersStyle(values: AnimatedNumber[], getStyle: (...values: number[]) => Record<string, unknown>): MotionAnimatedNumberStyle;
    useAnimatedNumberReaction: UseAnimatedNumberReaction<AnimatedNumber>;
}
export declare function createMotionDriver<A>(animations: A, { useIsomorphicLayoutEffect, useHydrating, normalizeValueWithProperty, disableAnimationProps, resolve, easingToBezier, getTransitionForKey, hasTransition, styleKeysForProperty, }: Rules): MotionDriver<A>;
export declare function readMotionStyle(animatedStyle: MotionAnimatedNumberStyle): Record<string, unknown>;
export declare function useMotionValues(hostRef: React.RefObject<HTMLElement | null>, animatedStyle: MotionAnimatedNumberStyle | undefined, resolve: ((source: Record<string, unknown>) => Record<string, unknown>) | undefined, { useIsomorphicLayoutEffect, normalizeValueWithProperty, frames, }: Pick<Rules, 'useIsomorphicLayoutEffect' | 'normalizeValueWithProperty'> & {
    frames: Frames;
}): ReturnType<typeof useAnimate>[0];
export {};
//# sourceMappingURL=driver.d.ts.map