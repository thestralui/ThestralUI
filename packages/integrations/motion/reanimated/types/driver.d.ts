import type { easingToBezier, getTransitionForKey, resolveTransition, ResolvedTransition } from '@thestralui/core/motion/resolveTransition';
import type { AnimationDriver, AnimationMetrics, AnimationText, UniversalAnimatedNumber, UseAnimatedNumberReaction } from '@thestralui/contracts/motion/animation-driver';
import React from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated';
export declare function createAnimatedComponent(host: React.ComponentType<any>): React.ComponentType<any>;
type ReanimatedAnimatedNumber = SharedValue<number>;
/** Spring animation configuration */
type SpringConfig = {
    type?: 'spring';
    delay?: number;
} & Partial<WithSpringConfig>;
/** Timing animation configuration */
type TimingConfig = {
    type: 'timing';
    delay?: number;
} & Partial<WithTimingConfig>;
/** Combined animation configuration type */
export type TransitionConfig = SpringConfig | TimingConfig;
type Transition = Parameters<typeof resolveTransition>[0];
type AnimatedNumber = UniversalAnimatedNumber<ReanimatedAnimatedNumber>;
type NumberStyleHook = (value: AnimatedNumber, getStyle: (current: number) => any) => unknown;
type Host = React.ComponentType<any>;
interface Rules {
    useIsomorphicLayoutEffect: typeof React.useLayoutEffect;
    useEvent<T extends (...args: any[]) => any>(callback: T): T;
    resolve(transition: Transition, state: 'enter' | 'exit' | 'default'): ResolvedTransition;
    easingToBezier: typeof easingToBezier;
    getTransitionForKey: typeof getTransitionForKey;
    hasTransition(resolved: ResolvedTransition): boolean;
    webHosts(): {
        View: Host;
        Text: Host;
    };
    computedStyle?(host: HTMLElement): CSSStyleDeclaration;
}
interface ReanimatedDriver<A> extends AnimationDriver<A, unknown, Transition> {
    needsCustomComponent: true;
    createAnimatedComponent: typeof createAnimatedComponent;
    View: Host;
    Text: Host;
    useTextMetrics(input: {
        inheritedText?: AnimationText | null;
        lineHeight?: AnimationMetrics['lineHeight'];
    }): {
        textChannel: AnimationText | null;
    } & ({
        style: null;
    } | {
        style: Record<string, unknown>;
        Text: Host;
        TextInput: Host;
    });
    useAnimatedNumber(initial: number): AnimatedNumber;
    useAnimatedNumberStyle: NumberStyleHook;
    useAnimatedNumbersStyle(values: AnimatedNumber[], getStyle: (...values: number[]) => any): unknown;
    useAnimatedNumberReaction: UseAnimatedNumberReaction<AnimatedNumber>;
}
export declare function createReanimatedDriver<A>(animations: A, { resolve, hasTransition, getTransitionForKey, easingToBezier, useIsomorphicLayoutEffect, useEvent, webHosts, computedStyle, }: Rules): ReanimatedDriver<A>;
export {};
//# sourceMappingURL=driver.d.ts.map