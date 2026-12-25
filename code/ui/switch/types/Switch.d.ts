import { type ThemeProps } from '@thestralui/core';
import type { SwitchComponent as SwitchFrameComponent, SwitchSharedProps, SwitchThumbActiveStyleProps, SwitchThumbComponent as SwitchThumbFrameComponent } from './types.js';
export declare const SwitchThumbFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const SwitchFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
type SwitchFactoryProps<Track extends SwitchFrameComponent = SwitchFrameComponent, Mark extends SwitchThumbFrameComponent = SwitchThumbFrameComponent> = {
    Frame?: Track;
    Thumb?: Mark;
    /**
     * theme the whole control swaps onto while checked, so the track fill and the
     * thumb move together. the `activeTheme` prop overrides it per instance.
     */
    activeTheme?: ThemeProps['name'];
};
export declare const Switch: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "dir" | "native" | "nativeProps" | "size" | keyof import("@thestralui/switch-headless").SwitchExtraProps | keyof import("./types.js").SwitchFrameActiveStyleProps> & import("@thestralui/switch-headless").SwitchExtraProps & {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    nativeProps?: import("@thestralui/react-native-types").SwitchProps;
} & import("./types.js").SwitchFrameActiveStyleProps & SwitchSharedProps, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, "dir" | "native" | "nativeProps" | "size" | keyof import("@thestralui/switch-headless").SwitchExtraProps | keyof import("./types.js").SwitchFrameActiveStyleProps>, import("@thestralui/core").StaticConfigPublic>, {
    Frame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        size?: string | number | boolean | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Thumb: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & SwitchSharedProps & SwitchThumbActiveStyleProps, import("@thestralui/core").StackStyleBase, Omit<{
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        size?: string | number | boolean | undefined;
    }, "activeStyle" | "size">, import("@thestralui/core").StaticConfigPublic>;
}>;
export declare const SwitchThumb: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & SwitchSharedProps & SwitchThumbActiveStyleProps, import("@thestralui/core").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, "activeStyle" | "size">, import("@thestralui/core").StaticConfigPublic>;
type SkinVariants<Frame> = Frame extends {
    __tama: [unknown, unknown, unknown, unknown, infer Variants, unknown];
} ? Omit<Variants, keyof (typeof SwitchFrame)['__tama'][4] | 'disabled'> : {};
type WithFrameVariants<Control, Extra> = Control extends {
    __tama: [
        infer Props,
        infer Ref,
        infer Native,
        infer Styles extends object,
        infer Variants,
        infer Statics
    ];
} ? import('@thestralui/core').ThestralUIComponent<Props, Ref, Native, Styles, Variants & Extra, Statics> : Control;
type CustomSwitch<Track, Mark> = keyof Track | keyof Mark extends never ? typeof Switch : import('@thestralui/core').Combined<WithFrameVariants<typeof Switch, Track>, {
    Frame: typeof Switch.Frame;
    Thumb: WithFrameVariants<typeof SwitchThumb, Mark>;
}>;
declare function createSwitchWithVariants<Track extends SwitchFrameComponent = SwitchFrameComponent, Mark extends SwitchThumbFrameComponent = SwitchThumbFrameComponent>(createProps: SwitchFactoryProps<Track, Mark>): CustomSwitch<SkinVariants<Track>, SkinVariants<Mark>>;
declare function createSwitchWithVariants(createProps: SwitchFactoryProps): typeof Switch;
export { createSwitchWithVariants as createSwitch };
//# sourceMappingURL=Switch.d.ts.map