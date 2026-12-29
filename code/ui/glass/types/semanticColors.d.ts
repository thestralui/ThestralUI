export declare function systemColors<Color>(scheme: 'light' | 'dark', PlatformColor: (name: string) => Color, { platform, modules, }: {
    platform: string;
    modules: {
        ThestralMaterialControls?: {
            systemColors?(dark: boolean): Record<string, string>;
        };
    };
}, nativeControlFailure: (control: string, reason: string) => void): Partial<{
    systemLabel: Color;
    systemSecondaryLabel: Color;
    systemSurface: Color;
    systemSecondarySurface: Color;
    systemSeparator: Color;
    systemLink: Color;
}> | Record<"systemLabel" | "systemLink" | "systemSecondaryLabel" | "systemSecondarySurface" | "systemSeparator" | "systemSurface", string>;
//# sourceMappingURL=semanticColors.d.ts.map