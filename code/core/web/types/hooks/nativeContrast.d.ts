type ContrastHost = {
    Platform: {
        OS: string;
    };
    AccessibilityInfo: {
        addEventListener(event: 'darkerSystemColorsChanged' | 'highTextContrastChanged', publish: (enabled: boolean) => void): {
            remove(): void;
        };
        isDarkerSystemColorsEnabled?(): Promise<boolean>;
        isHighTextContrastEnabled?(): Promise<boolean>;
    };
};
export declare function createContrastStore(native: ContrastHost): {
    subscribe: (listener: () => void) => () => void;
    getSnapshot: () => boolean;
};
export {};
//# sourceMappingURL=nativeContrast.d.ts.map