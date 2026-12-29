export type PressHandlers<Event> = {
    onClick(event: Event): void;
    onResponderGrant(event: Event): void | boolean;
    onResponderMove(event: Event): void;
    onResponderRelease(event: Event): void;
    onResponderTerminate(event: Event): void;
    onResponderTerminationRequest(): boolean;
    onStartShouldSetResponder(): boolean;
};
export declare function resolvePressability<Hook>(native: {
    usePressability?: Hook;
    default?: {
        usePressability?: Hook;
    };
}, legacy: () => Hook): Hook;
export declare function getPressability(): typeof import('react-native').usePressability;
//# sourceMappingURL=pressability.d.ts.map