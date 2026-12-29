import { type ComponentSize, type GetProps } from '../../../styling/types/types.js';
export type SwitchSize = ComponentSize | boolean;
export declare const SwitchFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
    disabled?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SwitchThumbFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const Switch: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "dir" | "native" | "nativeProps" | "size" | keyof import("./use-switch.js").SwitchExtraProps | keyof import("./switch.types.js").SwitchFrameActiveStyleProps> & import("./use-switch.js").SwitchExtraProps & {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    nativeProps?: import("../../../styling/types/native/index.js").SwitchProps;
} & import("./switch.types.js").SwitchFrameActiveStyleProps & import("./switch.types.js").SwitchSharedProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, "dir" | "native" | "nativeProps" | "size" | keyof import("./use-switch.js").SwitchExtraProps | keyof import("./switch.types.js").SwitchFrameActiveStyleProps>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Frame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        size?: string | number | boolean | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Thumb: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & import("./switch.types.js").SwitchSharedProps & import("./switch.types.js").SwitchThumbActiveStyleProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        size?: string | number | boolean | undefined;
    }, "activeStyle" | "size">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export declare const SwitchThumb: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & import("./switch.types.js").SwitchSharedProps & import("./switch.types.js").SwitchThumbActiveStyleProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, "activeStyle" | "size">, import("../../../styling/types/types.js").StaticConfigPublic>;
export type SwitchProps = GetProps<typeof Switch>;
//# sourceMappingURL=switch.skin.d.ts.map