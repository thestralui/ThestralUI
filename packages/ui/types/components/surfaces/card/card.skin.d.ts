import { type ComponentSize, type GetProps } from '../../../styling/types/types.js';
export type CardSize = ComponentSize | boolean;
export declare const CardFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof {
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    variant?: 'filled' | 'elevated' | 'outlined';
}> & {
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    variant?: 'filled' | 'elevated' | 'outlined';
}, import("../../../styling/types/types.js").StackStyleBase, {
    size?: CardSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const CardHeader: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    size?: CardSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const CardFooter: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    size?: CardSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const Card: import("../../../styling/withStaticProperties.js").Combined<import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof {
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    variant?: 'filled' | 'elevated' | 'outlined';
}> & {
    native?: import("@thestralui/core/controls/platform").NativeValue<'mobile' | 'ios' | 'android'>;
    variant?: 'filled' | 'elevated' | 'outlined';
}, import("../../../styling/types/types.js").StackStyleBase, {
    size?: CardSize | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>, {
    Header: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
        size?: CardSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Footer: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
        size?: CardSize | undefined;
    }, import("../../../styling/types/types.js").StaticConfigPublic>;
    Background: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export type CardProps = GetProps<typeof CardFrame>;
//# sourceMappingURL=card.skin.d.ts.map