import type { GetProps, ThestralUIElement } from '@thestralui/core';
import type { ScopedProps, SliderProps, SliderTrackProps } from './types.js';
export declare const SliderTrackFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, import("@thestralui/core").StackStyleBase, Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, import("@thestralui/core").StaticConfigPublic>;
declare const SliderTrack: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, "__scopeSlider" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & {
    __scopeSlider?: string;
}, import("@thestralui/core").StackStyleBase, Omit<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, "__scopeSlider" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
export declare const SliderActiveFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, import("@thestralui/core").StackStyleBase, Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, import("@thestralui/core").StaticConfigPublic>;
type SliderActiveProps = GetProps<typeof SliderActiveFrame>;
declare const SliderActive: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, "__scopeSlider" | "orientation" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, "orientation" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & {
    __scopeSlider?: string;
}, import("@thestralui/core").StackStyleBase, Omit<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, "__scopeSlider" | "orientation" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
export declare const SliderThumbFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    circular?: boolean | undefined;
    elevate?: boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export interface SliderThumbExtraProps {
    index?: number;
    /** thumb px before its first layout: a number, or a font size key */
    size?: string | number | boolean;
}
export type SliderThumbProps = GetProps<typeof SliderThumbFrame> & SliderThumbExtraProps;
declare const SliderThumb: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeSlider" | "circular" | "elevate" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof SliderThumbExtraProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "circular" | "elevate"> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, "circular" | "elevate">> & import("@thestralui/core").WithFlatVariantValues<{
    circular?: boolean | undefined;
    elevate?: boolean | undefined;
}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & SliderThumbExtraProps & {
    __scopeSlider?: string;
}, import("@thestralui/core").StackStyleBase, Omit<{
    circular?: boolean | undefined;
    elevate?: boolean | undefined;
}, "__scopeSlider" | "circular" | "elevate" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof SliderThumbExtraProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
declare const Slider: import("@thestralui/helpers").Combined<import("@thestralui/compose-refs").RefComponent<unknown, ScopedProps<SliderProps>>, {
    Track: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
        orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
    }, "__scopeSlider" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & {
        __scopeSlider?: string;
    }, import("@thestralui/core").StackStyleBase, Omit<Omit<{
        orientation?: "horizontal" | "vertical" | undefined;
    }, "orientation">, "__scopeSlider" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    TrackActive: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
        orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
    }, "__scopeSlider" | "orientation" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
        orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
    }, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<Omit<{
        orientation?: "horizontal" | "vertical" | undefined;
    }, "orientation">> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, "orientation" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & {
        __scopeSlider?: string;
    }, import("@thestralui/core").StackStyleBase, Omit<Omit<{
        orientation?: "horizontal" | "vertical" | undefined;
    }, "orientation">, "__scopeSlider" | "orientation" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Thumb: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeSlider" | "circular" | "elevate" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof SliderThumbExtraProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "circular" | "elevate"> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, "circular" | "elevate">> & import("@thestralui/core").WithFlatVariantValues<{
        circular?: boolean | undefined;
        elevate?: boolean | undefined;
    }> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & SliderThumbExtraProps & {
        __scopeSlider?: string;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        circular?: boolean | undefined;
        elevate?: boolean | undefined;
    }, "__scopeSlider" | "circular" | "elevate" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof SliderThumbExtraProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
}>;
declare const Track: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, "__scopeSlider" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & {
    __scopeSlider?: string;
}, import("@thestralui/core").StackStyleBase, Omit<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, "__scopeSlider" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
declare const Range: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, "__scopeSlider" | "orientation" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, "orientation" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & {
    __scopeSlider?: string;
}, import("@thestralui/core").StackStyleBase, Omit<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, "__scopeSlider" | "orientation" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
declare const Thumb: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeSlider" | "circular" | "elevate" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof SliderThumbExtraProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "circular" | "elevate"> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, "circular" | "elevate">> & import("@thestralui/core").WithFlatVariantValues<{
    circular?: boolean | undefined;
    elevate?: boolean | undefined;
}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps> & SliderThumbExtraProps & {
    __scopeSlider?: string;
}, import("@thestralui/core").StackStyleBase, Omit<{
    circular?: boolean | undefined;
    elevate?: boolean | undefined;
}, "__scopeSlider" | "circular" | "elevate" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof SliderThumbExtraProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
export { Range, Slider, SliderThumb, SliderTrack, SliderActive, Thumb, Track, };
export type { SliderProps, SliderActiveProps, SliderTrackProps };
//# sourceMappingURL=Slider.d.ts.map