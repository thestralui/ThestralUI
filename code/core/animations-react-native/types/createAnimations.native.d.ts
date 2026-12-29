import { easingToBezier, getTransitionForKey, resolveTransition, type AnimationsConfig, type ResolvedEntry, type ResolvedTransition } from "@thestralui/animation-helpers";
import type { AnimationDriverWithAnimatedNumbers, UseAnimatedNumberStyle, UseAnimatedNumberReaction, UniversalAnimatedNumber } from "@thestralui/web";
import { Animated } from "react-native";
import { AnimatedText, AnimatedView, useAnimatedNumber, useAnimatedNumbersStyle } from "./animated-driver.native.js";
import type { CreateAnimationsOptions } from "./types.js";
export type { easingToBezier, getTransitionForKey, resolveTransition, ResolvedEntry, ResolvedTransition };
export { AnimatedView, AnimatedText, useAnimatedNumber, useAnimatedNumbersStyle };
type RNAnimatedNum = UniversalAnimatedNumber<Animated.Value>;
export declare const useAnimatedNumberReaction: UseAnimatedNumberReaction<RNAnimatedNum>;
export declare const useAnimatedNumberStyle: UseAnimatedNumberStyle<RNAnimatedNum>;
export declare function createAnimations<A extends AnimationsConfig>(animations: A, options?: CreateAnimationsOptions): AnimationDriverWithAnimatedNumbers<A>;

//# sourceMappingURL=createAnimations.native.d.ts.map