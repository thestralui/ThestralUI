import { type InlineValues } from './inlineTheme.js';
import type { ThestralUIInternalConfig, VariableValIn } from '../types/types.js';
export { getInlineValuesKey, getMergedInlineTheme, getThemeKeySet, type InlineValues, } from './inlineTheme.js';
/**
 * Resolves one `<ThemeUpdate>` value to a CSS value string.
 * References emit var() so they stay live in the cascade; literals serialize
 * with the same unit rule numeric style props use (px unless unitless key).
 * Configured names resolve first; a lookup miss stays literal.
 */
export declare function resolveVariableValueToCSS(key: string, value: VariableValIn, conf: ThestralUIInternalConfig): string | undefined;
type VariablesCSS = {
    identifier: string;
    rules: string[];
};
/**
 * Builds the deterministic identifier and CSS rules for `<ThemeUpdate>` values.
 * Identifier is a pure function of the resolved declarations so SSR and
 * client agree, and a build-time extractor can precompute it.
 *
 * The themes map emits each bucket under its theme-class scope. dark/light
 * buckets keep the scheme strategy (two levels of light/dark inversion plus
 * the prefers-color-scheme fallback, matching getThemeCSSRules); other names
 * scope by plain theme class.
 */
export declare function getVariablesCSSRules(props: InlineValues, conf: ThestralUIInternalConfig): VariablesCSS | null;
/**
 * One authored theme-value clause the parser could not use. The runtime warns
 * and drops; zero-runtime turns each one into a rule 3 violation.
 */
export type InlineValueIssue = {
    key: string;
    raw: string;
    message: string;
};
export type InlineValueIssueSink = (issue: InlineValueIssue) => void;
/**
 * Reads theme-key props off a <ThemeUpdate> into the layer shape the rest of
 * the system already consumes. Returns null when the element carries no theme
 * key props at all, which is one loop over its props (two entries for a plain
 * `<ThemeUpdate>`) and no allocation.
 *
 * A key that is present but currently undefined still produces an empty
 * layer. Presence, not value, is what makes an element a theme-updating
 * one (the same rule `hasThemeUpdatingProps` applies to `name`), and it is
 * what keeps `<ThemeUpdate background={on ? 'red' : undefined}>` rendering the same
 * tree in both states instead of remounting its subtree when a value appears.
 */
export declare function getInlineValuesFromProps(props: Record<string, any>, conf: ThestralUIInternalConfig, onIssue?: InlineValueIssueSink): InlineValues | null;
//# sourceMappingURL=variables.d.ts.map