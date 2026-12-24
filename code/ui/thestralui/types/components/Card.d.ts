import { type ComponentSize, type GetProps } from '@thestralui/core';
export type CardSize = ComponentSize | boolean;
export declare const CardFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof {
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    variant?: 'filled' | 'elevated' | 'outlined';
}> & {
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    variant?: 'filled' | 'elevated' | 'outlined';
}, import("@thestralui/core").StackStyleBase, {
    size?: CardSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const CardHeader: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    size?: CardSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const CardFooter: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    size?: CardSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const Card: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof {
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    variant?: 'filled' | 'elevated' | 'outlined';
}> & {
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    variant?: 'filled' | 'elevated' | 'outlined';
}, import("@thestralui/core").StackStyleBase, {
    size?: CardSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>, {
    Header: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
        size?: CardSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Footer: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
        size?: CardSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Background: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
}>;
export type CardProps = GetProps<typeof CardFrame>;
//# sourceMappingURL=Card.d.ts.map