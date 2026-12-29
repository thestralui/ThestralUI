import type { BuildThemeSuiteProps } from '@thestralui/core/theme/theme-builder/types';
export declare function createStudioThemes(props: BuildThemeSuiteProps): {
    themeBuilder: import("@thestralui/core/theme/theme-builder/ThemeBuilder").ThemeBuilder<any>;
    themes: Record<"dark" | "light" | `dark_${string}` | `light_${string}`, {
        [x: string]: string;
    } & Record<string, string>>;
};
//# sourceMappingURL=createStudioThemes.d.ts.map