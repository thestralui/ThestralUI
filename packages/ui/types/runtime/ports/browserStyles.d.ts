export declare let claimThemeClass: (name: string, marker?: unknown, placement?: 'html' | 'body') => () => void;
export declare let writeFontStyle: (name: string, declarations: string[]) => void;
export declare function bindBrowserStyles(host: {
    claimThemeClass: typeof claimThemeClass;
    writeFontStyle: typeof writeFontStyle;
}): void;
//# sourceMappingURL=browserStyles.d.ts.map