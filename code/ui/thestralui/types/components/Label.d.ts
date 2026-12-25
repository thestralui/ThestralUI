import { type GetProps } from '@thestralui/core';
declare const LabelFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
    size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export type LabelProps = GetProps<typeof LabelFrame> & {
    htmlFor?: string;
};
export declare const Label: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
    size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
}, import("@thestralui/core").StaticConfigPublic> | import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").TextNonStyleProps, "size" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase> & Omit<import("@thestralui/core").TextNonStyleProps, "size"> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").TextStylePropsBase, "size">> & import("@thestralui/core").WithFlatVariantValues<{
    size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").TextStylePropsBase>>, keyof import("@thestralui/core").TextNonStyleProps> & {
    htmlFor?: string;
}, import("@thestralui/core").TextStylePropsBase, Omit<{
    size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
}, "size" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase>, import("@thestralui/core").StaticConfigPublic>;
export {};
//# sourceMappingURL=Label.d.ts.map