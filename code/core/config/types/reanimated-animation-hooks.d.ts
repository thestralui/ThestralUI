export declare const ResetPresence: (props: {
    children?: React.ReactNode;
    disabled?: boolean;
}) => React.ReactNode, usePresence: (registration?: import("@thestralui/web").PresenceRegistration) => import("@thestralui/web").UsePresenceResult, useAnimations: import("@thestralui/web/types/types").UseAnimationHook, useAnimatedNumber: import("@thestralui/web").UseAnimatedNumber<import("@thestralui/web").UniversalAnimatedNumber<any>>, useAnimatedNumberReaction: import("@thestralui/web").UseAnimatedNumberReaction<import("@thestralui/web").UniversalAnimatedNumber<any>>, useAnimatedNumberStyle: import("@thestralui/web").UseAnimatedNumberStyle<import("@thestralui/web").UniversalAnimatedNumber<any>>, useAnimatedNumbersStyle: import("@thestralui/web").UseAnimatedNumbersStyle<import("@thestralui/web").UniversalAnimatedNumber<any>>, View: any, Text: any, createAnimatedComponent: ((host: import("react").ComponentType<any>) => import("react").ComponentType<any>) | undefined, useTextMetrics: ((input: {
    inheritedText?: import("@thestralui/web").AnimatedTextChannel | null;
    lineHeight?: import("@thestralui/web").NativeTextMetrics['lineHeight'];
}) => {
    textChannel: import("@thestralui/web").AnimatedTextChannel | null;
} & ({
    style: null;
} | {
    style: Record<string, unknown>;
    Text: import("react").ComponentType<any>;
    TextInput: import("react").ComponentType<any>;
})) | undefined;
//# sourceMappingURL=reanimated-animation-hooks.d.ts.map