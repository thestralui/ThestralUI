import type { GetProps } from '@thestralui/web';
import { type NativeValue } from '@thestralui/web';
type CardOptions = {
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    variant?: 'filled' | 'elevated' | 'outlined';
};
declare const NativeCardFrame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/web").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof CardOptions> & CardOptions, import("@thestralui/web").StackStyleBase, Omit<{
    variant?: "elevated" | "filled" | "outlined" | undefined;
}, keyof CardOptions>, import("@thestralui/web").StaticConfigPublic>;
export declare const CardFrame: typeof NativeCardFrame;
export declare const CardHeader: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/web").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
export declare const CardFooter: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/web").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
export declare const CardBackground: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/web").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
export type CardHeaderProps = GetProps<typeof CardHeader>;
export type CardFooterProps = GetProps<typeof CardFooter>;
export type CardProps = GetProps<typeof CardFrame>;
export declare const Card: import("@thestralui/web").Combined<import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/web").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof CardOptions> & CardOptions, import("@thestralui/web").StackStyleBase, Omit<{
    variant?: "elevated" | "filled" | "outlined" | undefined;
}, keyof CardOptions>, import("@thestralui/web").StaticConfigPublic>, {
    Header: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/web").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
    Footer: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/web").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
    Background: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, import("@thestralui/web").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
}>;
export {};
//# sourceMappingURL=Card.d.ts.map