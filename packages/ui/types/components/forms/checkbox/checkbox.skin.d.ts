import { type ComponentSize, type GetProps } from '../../../styling/types/types.js';
export type CheckboxSize = ComponentSize | boolean;
export declare const CheckboxFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "native" | keyof import("./use-checkbox.js").CheckboxExtraProps | keyof {
    activeStyle?: import("../../../styling/types/types.js").StylePiece;
    activeTheme?: string | null;
}> & import("./use-checkbox.js").CheckboxExtraProps & {
    native?: import("@thestralui/core/controls/platform").NativeValue;
} & {
    activeStyle?: import("../../../styling/types/types.js").StylePiece;
    activeTheme?: string | null;
}, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: CheckboxSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const CheckboxIndicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "activeStyle" | "forceMount"> & {
    forceMount?: boolean;
} & {
    activeStyle?: import("../../../styling/types/types.js").StylePiece;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    active?: boolean | undefined;
}, "activeStyle" | "forceMount">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const Checkbox: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "native" | keyof import("./use-checkbox.js").CheckboxExtraProps | keyof {
    activeStyle?: import("../../../styling/types/types.js").StylePiece;
    activeTheme?: string | null;
}> & import("./use-checkbox.js").CheckboxExtraProps & {
    native?: import("@thestralui/core/controls/platform").NativeValue;
} & {
    activeStyle?: import("../../../styling/types/types.js").StylePiece;
    activeTheme?: string | null;
}, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    size?: CheckboxSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Indicator: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "activeStyle" | "forceMount"> & {
        forceMount?: boolean;
    } & {
        activeStyle?: import("../../../styling/types/types.js").StylePiece;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        active?: boolean | undefined;
    }, "activeStyle" | "forceMount">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export type CheckboxProps = GetProps<typeof Checkbox>;
//# sourceMappingURL=checkbox.skin.d.ts.map