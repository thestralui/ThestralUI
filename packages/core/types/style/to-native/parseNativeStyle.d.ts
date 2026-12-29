/**
 * parses CSS string values into RN object format on native,
 * preserving DynamicColorIOS objects from the token map.
 *
 * supports: backgroundImage (linear-gradient), boxShadow, textShadow
 * filter has no RN object equivalent, returns undefined (falls back to string)
 */
type TokenMap = Map<string, any>;
export declare function parseNativeStyle(normalizeColor: (value: string) => unknown, key: string, cssString: string, tokenMap?: TokenMap): any | undefined;
export {};
//# sourceMappingURL=parseNativeStyle.d.ts.map