import type { easingToBezier, getTransitionForKey, resolveTransition, ResolvedTransition } from '@thestralui/core/motion/resolveTransition';
import type { AnimationDriver, AnimationText, AnimationMetrics, UniversalAnimatedNumber, UseAnimatedNumberReaction, UseAnimatedNumberStyle } from '@thestralui/contracts/motion/animation-driver';
import React from 'react';
import { Animated, TextInput } from 'react-native';
export declare const AnimatedView: typeof Animated.View;
export declare const AnimatedText: typeof Animated.Text;
declare let animatedTextInput: ReturnType<typeof Animated.createAnimatedComponent<typeof TextInput>> | undefined;
export declare function useAnimatedNumber(initial: number): UniversalAnimatedNumber<Animated.Value>;
type RNAnimatedNum = UniversalAnimatedNumber<Animated.Value>;
export declare const useAnimatedNumberReaction: UseAnimatedNumberReaction<RNAnimatedNum>;
export declare const useAnimatedNumberStyle: UseAnimatedNumberStyle<RNAnimatedNum, number | Animated.Value>;
export declare const useAnimatedNumbersStyle: (vals: RNAnimatedNum[], getStyle: (...currentValues: any[]) => any) => any;
export declare function useTextMetrics({ inheritedText, lineHeight, }: {
    inheritedText?: AnimationText | null;
    lineHeight?: AnimationMetrics['lineHeight'];
}): {
    textChannel: AnimationText | null;
} & ({
    style: null;
} | {
    style: Record<string, unknown>;
    Text: typeof AnimatedText;
    TextInput: NonNullable<typeof animatedTextInput>;
});
type Transition = Parameters<typeof resolveTransition>[0];
interface Rules {
    useIsomorphicLayoutEffect: typeof React.useLayoutEffect;
    resolve(transition: Transition, state: 'enter' | 'exit' | 'default'): ResolvedTransition;
    easingToBezier: typeof easingToBezier;
    getTransitionForKey: typeof getTransitionForKey;
}
export declare function createAnimatedDriver<A>(animations: A, { resolve, getTransitionForKey, easingToBezier, useIsomorphicLayoutEffect }: Rules, nativeDriver?: boolean): AnimationDriver<A, unknown, Transition>;
export {};
