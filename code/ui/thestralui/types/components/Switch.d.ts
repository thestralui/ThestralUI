import { type ComponentSize, type GetProps } from '@thestralui/core';
export type SwitchSize = ComponentSize | boolean;
export declare const SwitchFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    frameWidth?: number | undefined;
    rtl?: boolean | undefined;
    size?: string | number | boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const SwitchThumbFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    rtl?: boolean | undefined;
    size?: string | number | boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const Switch: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "dir" | "native" | "nativeProps" | "size" | keyof import("@thestralui/switch-headless").SwitchExtraProps | keyof import("@thestralui/switch").SwitchFrameActiveStyleProps> & import("@thestralui/switch-headless").SwitchExtraProps & {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    nativeProps?: import("@thestralui/react-native-types").SwitchProps;
} & import("@thestralui/switch").SwitchFrameActiveStyleProps & import("@thestralui/switch").SwitchSharedProps, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    rtl?: boolean | undefined;
    size?: string | number | boolean | undefined;
}, "dir" | "native" | "nativeProps" | "size" | keyof import("@thestralui/switch-headless").SwitchExtraProps | keyof import("@thestralui/switch").SwitchFrameActiveStyleProps>, import("@thestralui/core").StaticConfigPublic>, {
    Frame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        rtl?: boolean | undefined;
        size?: string | number | boolean | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Thumb: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & import("@thestralui/switch").SwitchSharedProps & import("@thestralui/switch").SwitchThumbActiveStyleProps, import("@thestralui/core").StackStyleBase, Omit<{
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        rtl?: boolean | undefined;
        size?: string | number | boolean | undefined;
    }, "activeStyle" | "size">, import("@thestralui/core").StaticConfigPublic>;
}>;
export declare const SwitchThumb: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & import("@thestralui/switch").SwitchSharedProps & import("@thestralui/switch").SwitchThumbActiveStyleProps, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    rtl?: boolean | undefined;
    size?: string | number | boolean | undefined;
}, "activeStyle" | "size">, import("@thestralui/core").StaticConfigPublic>;
export type SwitchProps = GetProps<typeof Switch>;
//# sourceMappingURL=Switch.d.ts.map