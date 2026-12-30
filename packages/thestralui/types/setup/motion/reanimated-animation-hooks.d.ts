export declare const ResetPresence: (props: {
    children?: React.ReactNode;
    disabled?: boolean;
}) => React.ReactNode, usePresence: (registration?: import("@thestralui/ui/styling/types/types").PresenceRegistration) => import("@thestralui/ui/styling/types/types").UsePresenceResult, useAnimations: import("@thestralui/ui/styling/types/types").UseAnimationHook, useAnimatedNumber: import("@thestralui/ui/styling/types/types").UseAnimatedNumber<import("@thestralui/contracts/motion/animation-driver").UniversalAnimatedNumber<any>>, useAnimatedNumberReaction: import("@thestralui/ui/styling/types/types").UseAnimatedNumberReaction<import("@thestralui/contracts/motion/animation-driver").UniversalAnimatedNumber<any>>, useAnimatedNumberStyle: import("@thestralui/ui/styling/types/types").UseAnimatedNumberStyle<import("@thestralui/contracts/motion/animation-driver").UniversalAnimatedNumber<any>>, useAnimatedNumbersStyle: import("@thestralui/ui/styling/types/types").UseAnimatedNumbersStyle<import("@thestralui/contracts/motion/animation-driver").UniversalAnimatedNumber<any>>, View: any, Text: any, createAnimatedComponent: ((host: import("react").ComponentType<any>) => import("react").ComponentType<any>) | undefined, useTextMetrics: ((input: {
    inheritedText?: import("@thestralui/ui/styling/typography/nativeTextMetrics").AnimatedTextChannel | null;
    lineHeight?: import("@thestralui/core/style/to-native/textMetrics").NativeTextMetrics['lineHeight'];
}) => {
    textChannel: import("@thestralui/ui/styling/typography/nativeTextMetrics").AnimatedTextChannel | null;
} & ({
    style: null;
} | {
    style: Record<string, unknown>;
    Text: import("react").ComponentType<any>;
    TextInput: import("react").ComponentType<any>;
})) | undefined;
//# sourceMappingURL=reanimated-animation-hooks.d.ts.map