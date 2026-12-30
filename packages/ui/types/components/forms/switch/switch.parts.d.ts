import { type ThemeProps } from '../../../styling/types/types.js';
import type { SwitchComponent as SwitchFrameComponent, SwitchSharedProps, SwitchThumbActiveStyleProps, SwitchThumbComponent as SwitchThumbFrameComponent } from './switch.types.js';
export declare const SwitchThumbFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const SwitchFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
type SwitchFactoryProps<Track extends SwitchFrameComponent = SwitchFrameComponent, Mark extends SwitchThumbFrameComponent = SwitchThumbFrameComponent> = {
    Frame?: Track;
    Thumb?: Mark;
    /**
     * theme the whole control swaps onto while checked, so the track fill and the
     * thumb move together. the `activeTheme` prop overrides it per instance.
     */
    activeTheme?: ThemeProps['name'];
};
export declare const Switch: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "dir" | "native" | "nativeProps" | "size" | keyof import("./use-switch.js").SwitchExtraProps | keyof import("./switch.types.js").SwitchFrameActiveStyleProps> & import("./use-switch.js").SwitchExtraProps & {
    dir?: 'ltr' | 'rtl';
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    nativeProps?: import("../../../styling/types/native/index.js").SwitchProps;
} & import("./switch.types.js").SwitchFrameActiveStyleProps & SwitchSharedProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, "dir" | "native" | "nativeProps" | "size" | keyof import("./use-switch.js").SwitchExtraProps | keyof import("./switch.types.js").SwitchFrameActiveStyleProps>, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Frame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        size?: string | number | boolean | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Thumb: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & SwitchSharedProps & SwitchThumbActiveStyleProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        active?: boolean | undefined;
        frameWidth?: number | undefined;
        size?: string | number | boolean | undefined;
    }, "activeStyle" | "size">, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export declare const SwitchThumb: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "activeStyle" | "size"> & SwitchSharedProps & SwitchThumbActiveStyleProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    active?: boolean | undefined;
    frameWidth?: number | undefined;
    size?: string | number | boolean | undefined;
}, "activeStyle" | "size">, import("../../../styling/types/types.js").StaticConfigPublic>;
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
} ? import('../../../styling/types/types.js').ThestralUIComponent<Props, Ref, Native, Styles, Variants & Extra, Statics> : Control;
type CustomSwitch<Track, Mark> = keyof Track | keyof Mark extends never ? typeof Switch : import('../../../styling/withStaticProperties.js').Combined<WithFrameVariants<typeof Switch, Track>, {
    Frame: typeof Switch.Frame;
    Thumb: WithFrameVariants<typeof SwitchThumb, Mark>;
}>;
declare function createSwitchWithVariants<Track extends SwitchFrameComponent = SwitchFrameComponent, Mark extends SwitchThumbFrameComponent = SwitchThumbFrameComponent>(createProps: SwitchFactoryProps<Track, Mark>): CustomSwitch<SkinVariants<Track>, SkinVariants<Mark>>;
declare function createSwitchWithVariants(createProps: SwitchFactoryProps): typeof Switch;
export { createSwitchWithVariants as createSwitch };
//# sourceMappingURL=switch.parts.d.ts.map