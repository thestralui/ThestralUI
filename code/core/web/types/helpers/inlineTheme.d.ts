import { type ThemeUpdateState } from './themeUpdateState.js';
import type { ThestralUIInternalConfig, ThemeKeys, ThemeName, Variable, VariableValIn } from '../types.js';
export type InlineValues = {
    values?: {
        [Key in ThemeKeys]?: VariableValIn;
    };
    themes?: {
        [Name in ThemeName]?: {
            [Key in ThemeKeys]?: VariableValIn;
        };
    };
};
export declare const getThemeKeySet: (conf: ThestralUIInternalConfig) => Set<string>;
export declare const getThemedBucketNames: (themes: InlineValues['themes']) => string[];
export declare const getThemeBucketNames: (conf: ThestralUIInternalConfig) => Set<string>;
export declare const warnOnUnknownThemeBucket: (name: string, conf: ThestralUIInternalConfig) => void;
export declare const getCycleDroppedKeys: (props: InlineValues, allowed?: Set<string>) => Set<string> | null;
export declare const serializeInlineValue: (value: VariableValIn) => string;
export declare const getInlineValuesKey: (inline: InlineValues) => string;
/**
 * Builds the merged theme for a `<ThemeUpdate>` layer: parent theme spread plus
 * overridden keys as variables, resolved per the shared contract (effective
 * map = values + matching non-scheme theme buckets + scheme bucket,
 * fixed-point references, cycle-involved keys dropped everywhere). Non-scheme
 * buckets match the subtree's resolved theme name by segment (bucket "blue"
 * under "dark_blue"), mirroring the theme-class scoping on web; dark/light
 * buckets resolve by the scheme derived from the theme name. Returns the
 * parent theme unchanged when nothing applies. Identity-stable per
 * (parentTheme, values, matched buckets, scheme) so snapshot bailouts and
 * proxy caches hold.
 */
export declare function getMergedInlineTheme(parentTheme: Record<string, Variable>, inline: InlineValues, themeName: string | undefined, conf: ThestralUIInternalConfig): Record<string, Variable>;
export declare function createThemeUpdateState(values: InlineValues, className?: string): ThemeUpdateState;
//# sourceMappingURL=inlineTheme.d.ts.map