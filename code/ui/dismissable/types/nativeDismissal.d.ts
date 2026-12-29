type Activity = {
    BackHandler: {
        addEventListener(event: 'hardwareBackPress', listener: () => boolean): {
            remove(): void;
        };
    };
};
export declare function subscribeBack(native: Activity, listener: () => boolean): (() => void) | undefined;
export {};
//# sourceMappingURL=nativeDismissal.d.ts.map