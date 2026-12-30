export declare let stackTheme: <Theme extends {
    dark: boolean;
    fonts: object;
    colors: object;
}>(theme: Theme, ReactNative: {
    Appearance?: {
        getColorScheme?(): string | null | undefined;
    };
    PlatformColor: (name: string) => unknown;
}) => Theme & {
    fonts: object;
    colors: object;
};
export declare function bindStackTheme(host: {
    stackTheme: typeof stackTheme;
}): void;
//# sourceMappingURL=stack-theme.d.ts.map