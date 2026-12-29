type PaletteDeclarations = {
    values: Record<string, string>;
    scheme?: 'light' | 'dark';
    metadata: {
        first?: string;
        keys?: Record<string, string>;
        numbers?: Record<string, number>;
    };
};
export declare function readThemePalettes(colorVarToVal: Record<string, string>, themeSchemeSelectorPrefix: string): {
    palettes: Map<string, PaletteDeclarations>;
    first: string;
};
export declare function getThemeNameFromSelector(selector: string): string | undefined;
export {};
//# sourceMappingURL=hydrateThemes.d.ts.map