import { type ComponentSize, type GetProps } from '@thestralui/core';
export type CheckboxSize = ComponentSize | boolean;
export declare const CheckboxFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "native" | keyof import("@thestralui/checkbox-headless").CheckboxExtraProps | keyof {
    activeStyle?: import("@thestralui/core").StylePiece;
    activeTheme?: string | null;
}> & import("@thestralui/checkbox-headless").CheckboxExtraProps & {
    native?: import("@thestralui/core").NativeValue;
} & {
    activeStyle?: import("@thestralui/core").StylePiece;
    activeTheme?: string | null;
}, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: CheckboxSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const CheckboxIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "activeStyle" | "forceMount"> & {
    forceMount?: boolean;
} & {
    activeStyle?: import("@thestralui/core").StylePiece;
}, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
}, "activeStyle" | "forceMount">, import("@thestralui/core").StaticConfigPublic>;
export declare const Checkbox: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "native" | keyof import("@thestralui/checkbox-headless").CheckboxExtraProps | keyof {
    activeStyle?: import("@thestralui/core").StylePiece;
    activeTheme?: string | null;
}> & import("@thestralui/checkbox-headless").CheckboxExtraProps & {
    native?: import("@thestralui/core").NativeValue;
} & {
    activeStyle?: import("@thestralui/core").StylePiece;
    activeTheme?: string | null;
}, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: CheckboxSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>, {
    Indicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "activeStyle" | "forceMount"> & {
        forceMount?: boolean;
    } & {
        activeStyle?: import("@thestralui/core").StylePiece;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        active?: boolean | undefined;
    }, "activeStyle" | "forceMount">, import("@thestralui/core").StaticConfigPublic>;
}>;
export type CheckboxProps = GetProps<typeof Checkbox>;
//# sourceMappingURL=Checkbox.d.ts.map