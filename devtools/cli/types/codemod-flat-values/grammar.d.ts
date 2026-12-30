import { shorthands } from '@thestralui/presets/shorthands/v6';
import * as styleGrammarTooling from '@thestralui/tailwind/tooling';
import type { ConvertLegacyConditionOptions, LegacyConditionError, LegacyConditionResult } from './legacyConditions.js';
import type { ConversionReason, ConversionTargets, HostView, ModifierRegistryView, ParsedClause, ParsedValue } from '@thestralui/tailwind/tooling';
import { pseudoToModifier } from './legacyConditions.js';
export declare const assessFlatConversion: typeof styleGrammarTooling.assessFlatConversion, createModifierRegistry: typeof styleGrammarTooling.createModifierRegistry, expandToLonghands: typeof styleGrammarTooling.expandToLonghands, grammarPlatformNames: ReadonlySet<string>, mergeProgramValues: typeof styleGrammarTooling.mergeProgramValues, parseValue: typeof styleGrammarTooling.parseValue, parseTransformString: typeof styleGrammarTooling.parseTransformString;
export { pseudoToModifier };
export type { ConversionReason, ConversionTargets, HostView, ModifierRegistryView, ParsedClause, ParsedValue, };
export { shorthands };
export declare function convertLegacyConditionProp(propName: string, value: unknown, options: ConvertLegacyConditionOptions): LegacyConditionResult | null;
/** every prop spelling the codemod treats as carrying a style value */
declare const stylePropsTextOnly: {
    WebkitBoxOrient: true;
    WebkitLineClamp: true;
    color: true;
    font: true;
    fontFamily: true;
    fontSize: true;
    fontStyle: true;
    fontVariant: true;
    fontVariationSettings: true;
    fontWeight: true;
    letterSpacing: true;
    lineHeight: true;
    textAlign: true;
    textDecoration: true;
    textDecorationColor: true;
    textDecorationDistance: true;
    textDecorationLine: true;
    textDecorationStyle: true;
    textOverflow: true;
    textShadow: true;
    textShadowColor: true;
    textShadowOffset: true;
    textShadowRadius: true;
    textTransform: true;
    userSelect: true;
    verticalAlign: true;
    whiteSpace: true;
    wordWrap: true;
    writingDirection: true;
};
export { stylePropsTextOnly };
export declare const styleProps: ReadonlySet<string>;
/**
 * variant props whose values are size tokens. no program is built for them,
 * but v3 reads the value as a size-scale key and a `$` spelling finds nothing
 */
export declare const tokenVariantProps: ReadonlySet<string>;
/** the media keys of the V6 default config, plus the two motion queries */
export declare const codemodMediaNames: readonly string[];
export declare function resolveProp(prop: string): string;
export interface SharedPayload {
    payload: string | null;
    errors: readonly LegacyConditionError[];
}
export declare function sharedPayload(prop: string, value: unknown, registry: ModifierRegistryView): SharedPayload;
export interface FlatString {
    /** the flat spelling, or null when the shared converter refused the value */
    text: string | null;
    error: LegacyConditionError | null;
}
/**
 * The flat spelling of a legacy string, taken from the shared converter rather
 * than re-derived. That converter drops `$` from token spellings anywhere in a
 * composite value and refuses a value that mixes `$` with quoted or unquoted
 * `url()` content, where a `$` is literal CSS the resolver never reads as a
 * token candidate.
 */
export declare function flatStringValue(value: string, registry: ModifierRegistryView): FlatString;
/**
 * The unit a raw number carries for this property, taken from the shared
 * converter itself: `px` for lengths, `deg` for `rotate`, nothing for the
 * unitless table. A dynamic numeric expression interpolates with the same
 * suffix a literal would have received.
 */
export declare function unitSuffix(prop: string, registry: ModifierRegistryView): string;
export declare const printProgram: typeof styleGrammarTooling.formatParsedValue;
//# sourceMappingURL=grammar.d.ts.map