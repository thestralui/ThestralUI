import { modifierAliases } from "../runtime/stateModifiers.js";
import type { TokenCategory } from "../runtime/utilityProps.js";
export { modifierAliases };
export { borderSideSuffix, getTokenCategory, insetAxisProps, percentUtilityProps, radiusCornerProps, sizeUtilityProps, type StandardTokenCategory, type TokenCategory } from "../runtime/utilityProps.js";
export type Convenience = "alignment-alias" | "angle" | "bare-border" | "flex-bundle" | "font-generic" | "integer" | "percentage" | "sizing-keyword" | "spacing-scale" | "zero";
export interface GrammarEntry {
	prop: string;
	prefix: string;
	tokenCategory?: TokenCategory;
	conveniences?: readonly Convenience[];
	convert?: boolean;
}
export declare const grammarEntries: readonly GrammarEntry[];
export declare const propToGrammarEntry: Readonly<Record<string, GrammarEntry>>;
export declare const prefixToEntries: Readonly<Record<string, readonly GrammarEntry[]>>;
export declare const standaloneValueProps: Readonly<Record<string, Readonly<Record<string, string>>>>;
export declare const fontWeightNames: Readonly<Record<string, string>>;
export declare const wholeClassUtilities: Readonly<Record<string, Readonly<Record<string, string | number>>>>;
export declare const wholeClassConveniences: Readonly<Record<string, Convenience>>;
export declare const textAlignKeywords: ReadonlySet<string>;

//# sourceMappingURL=registry.d.ts.map