type SystemName = 'systemLabel' | 'systemSecondaryLabel' | 'systemSurface' | 'systemSecondarySurface' | 'systemSeparator' | 'systemLink';
export declare let systemColors: <Color>(scheme: 'light' | 'dark', PlatformColor: (name: string) => Color, environment: {
    platform: string;
    modules: {
        ThestralMaterialControls?: {
            systemColors?(dark: boolean): Record<string, string>;
        };
    };
}, nativeControlFailure: (control: string, reason: string) => void) => Record<SystemName, string> | Partial<Record<SystemName, Color>>;
export declare function bindSystemColors(host: {
    systemColors: typeof systemColors;
}): void;
export {};
//# sourceMappingURL=system-colors.d.ts.map