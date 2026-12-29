import { easingToBezier, getTransitionForKey, resolveTransition, type AnimationsConfig, type ResolvedEntry, type ResolvedTransition } from '@thestralui/ui/styling/motion/index';
import type { AnimationDriverWithAnimatedNumbers, UseAnimatedNumberReaction, UniversalAnimatedNumber } from '../../styling/index.js';
import { Animated, nativeHost } from '@thestralui/native/rendering/primitives.native';
import type { UseAnimatedNumberStyle, AnimationMetrics, AnimationText } from '@thestralui/contracts/motion/animation-driver';
import type { CreateAnimationsOptions } from './types.js';
export type { easingToBezier, getTransitionForKey, resolveTransition, ResolvedEntry, ResolvedTransition, };
export declare const AnimatedView: typeof Animated.View;
export declare const AnimatedText: typeof Animated.Text;
declare let animatedTextInput: ReturnType<typeof Animated.createAnimatedComponent<typeof nativeHost.TextInput>> | undefined;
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
export declare function createAnimations<A extends AnimationsConfig>(animations: A, options?: CreateAnimationsOptions): AnimationDriverWithAnimatedNumbers<A>;
//# sourceMappingURL=createAnimations.native.d.ts.map