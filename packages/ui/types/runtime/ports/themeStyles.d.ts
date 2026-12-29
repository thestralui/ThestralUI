export declare let retainOverride: (override: {
    identifier: string;
    rules: string[];
}) => (() => void) | undefined;
export declare let initialStyles: (config: {
    getCSS(): string;
}, nonce?: string) => string;
export declare function bindThemeStyles(host: {
    retainOverride: typeof retainOverride;
    initialStyles: typeof initialStyles;
}): void;
//# sourceMappingURL=themeStyles.d.ts.map