import { type ThemeProps } from '@thestralui/core';
import type { SwitchComponent as SwitchFrameComponent, SwitchSharedProps, SwitchThumbActiveStyleProps, SwitchThumbComponent as SwitchThumbFrameComponent } from './types.js';
export declare const SwitchThumbFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    rtl?: boolean | undefined;
    size?: string | number | boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const SwitchFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    rtl?: boolean | undefined;
    size?: string | number | boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare function createSwitch(createProps: {
    Frame?: SwitchFrameComponent;
    Thumb?: SwitchThumbFrameComponent;
    /**
     * theme the whole control swaps onto while checked, so the track fill and the
     * thumb move together. the `activeTheme` prop overrides it per instance.
     */
    activeTheme?: ThemeProps['name'];
}): import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "dir" | "native" | "nativeProps" | "size" | keyof import("@thestralui/switch-headless").SwitchExtraProps | keyof import("./types.js").SwitchFrameActiveStyleProps> & import("@thestralui/switch-headless").SwitchExtraProps & {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    nativeProps?: import("@thestralui/react-native-types").SwitchProps;
} & import("./types.js").SwitchFrameActiveStyleProps & SwitchSharedProps, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    rtl?: boolean | undefined;
    size?: string | number | boolean | undefined;
}, "dir" | "native" | "nativeProps" | "size" | keyof import("@thestralui/switch-headless").SwitchExtraProps | keyof import("./types.js").SwitchFrameActiveStyleProps>, import("@thestralui/core").StaticConfigPublic>, {
    Frame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        rtl?: boolean | undefined;
        size?: string | number | boolean | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Thumb: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & SwitchSharedProps & SwitchThumbActiveStyleProps, import("@thestralui/core").StackStyleBase, Omit<{
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        rtl?: boolean | undefined;
        size?: string | number | boolean | undefined;
    }, "activeStyle" | "size">, import("@thestralui/core").StaticConfigPublic>;
}>;
export declare const Switch: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "dir" | "native" | "nativeProps" | "size" | keyof import("@thestralui/switch-headless").SwitchExtraProps | keyof import("./types.js").SwitchFrameActiveStyleProps> & import("@thestralui/switch-headless").SwitchExtraProps & {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    nativeProps?: import("@thestralui/react-native-types").SwitchProps;
} & import("./types.js").SwitchFrameActiveStyleProps & SwitchSharedProps, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    rtl?: boolean | undefined;
    size?: string | number | boolean | undefined;
}, "dir" | "native" | "nativeProps" | "size" | keyof import("@thestralui/switch-headless").SwitchExtraProps | keyof import("./types.js").SwitchFrameActiveStyleProps>, import("@thestralui/core").StaticConfigPublic>, {
    Frame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        rtl?: boolean | undefined;
        size?: string | number | boolean | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Thumb: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & SwitchSharedProps & SwitchThumbActiveStyleProps, import("@thestralui/core").StackStyleBase, Omit<{
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        rtl?: boolean | undefined;
        size?: string | number | boolean | undefined;
    }, "activeStyle" | "size">, import("@thestralui/core").StaticConfigPublic>;
}>;
export declare const SwitchThumb: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & SwitchSharedProps & SwitchThumbActiveStyleProps, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    rtl?: boolean | undefined;
    size?: string | number | boolean | undefined;
}, "activeStyle" | "size">, import("@thestralui/core").StaticConfigPublic>;
//# sourceMappingURL=Switch.d.ts.map