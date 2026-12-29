export declare let resolveSafeAreaVariable: (name: string) => string | number | undefined;
export declare let subscribeToSafeArea: (listener: () => void) => (() => void) | undefined;
export declare function bindResolveSafeAreaVariable(host: {
    resolveSafeAreaVariable: typeof resolveSafeAreaVariable;
    subscribeToSafeArea: typeof subscribeToSafeArea;
}): void;
//# sourceMappingURL=resolveSafeAreaVariable.d.ts.map