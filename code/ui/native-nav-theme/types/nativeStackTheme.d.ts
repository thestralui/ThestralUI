export declare function stackTheme<Theme extends {
    dark: boolean;
    fonts: object;
    colors: object;
}>(theme: Theme, ReactNative: {
    Appearance?: {
        getColorScheme?(): string | null | undefined;
    };
    PlatformColor: (name: string) => unknown;
}): Theme & {
    fonts: object;
    colors: object;
};
//# sourceMappingURL=nativeStackTheme.d.ts.map