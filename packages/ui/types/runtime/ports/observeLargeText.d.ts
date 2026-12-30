export declare let initialLargeText: (accessibilityTextScale: number) => boolean;
export declare let observeLargeText: (publish: (large: boolean) => void, accessibilityTextScale: number) => () => void;
export declare function bindObserveLargeText(host: {
    initialLargeText: typeof initialLargeText;
    observeLargeText: typeof observeLargeText;
}): void;
//# sourceMappingURL=observeLargeText.d.ts.map