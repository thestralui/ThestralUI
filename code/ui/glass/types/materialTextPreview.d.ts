/** Resolve a minimum reading preview for a TypographyProvider at scale 1.
 * Android converts the size and line height separately. Preserve any
 * larger native text preference and leave scaling enabled on the text.
 */
export declare function getMaterialTextPreview(role: {
    size: number;
    leading: number;
}, minimumScale: number): {
    size: number;
    leading: number;
} | undefined;
/** Redistribute an inset choice’s vertical padding for high-contrast ink.
 * The text advance, wrapping width and total inset stay unchanged.
 */
export declare function getMaterialChoiceInsets(text: string, role: {
    size: number;
    family: string;
    weight: string;
    lineHeight: number;
    maxFontSizeMultiplier: number;
    style: {
        padding?: number;
    };
}): {
    paddingTop: number;
    paddingBottom: number;
    marginTop?: number;
    marginBottom?: number;
    lineHeight?: number;
} | undefined;
//# sourceMappingURL=materialTextPreview.d.ts.map