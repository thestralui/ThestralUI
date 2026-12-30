import { nativeHost } from '@thestralui/native/rendering/primitives.native';
export declare function systemColorTokens(scheme: 'light' | 'dark'): Partial<{
    systemLabel: nativeHost.NativeColorValue;
    systemSecondaryLabel: nativeHost.NativeColorValue;
    systemSurface: nativeHost.NativeColorValue;
    systemSecondarySurface: nativeHost.NativeColorValue;
    systemSeparator: nativeHost.NativeColorValue;
    systemLink: nativeHost.NativeColorValue;
}> | Record<"systemLabel" | "systemLink" | "systemSecondaryLabel" | "systemSecondarySurface" | "systemSeparator" | "systemSurface", string>;
//# sourceMappingURL=resolve-system-colors.native.d.ts.map