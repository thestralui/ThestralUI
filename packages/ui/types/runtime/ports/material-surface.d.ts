export declare let surfaceFills: (controls?: {
    systemColors?(dark: boolean): {
        systemSurface?: string;
    };
}) => `${string} dark:${string}` | undefined;
export declare function bindMaterialSurface(host: {
    surfaceFills: typeof surfaceFills;
}): void;
//# sourceMappingURL=material-surface.d.ts.map