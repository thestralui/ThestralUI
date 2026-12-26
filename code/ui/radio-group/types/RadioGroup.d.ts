import type { GetProps, StylePiece, WithDeclaredVariants } from '@thestralui/core';
import type { RadioGroupContextValue, RadioGroupItemContextValue } from '@thestralui/radio-headless';
import { type RovingFocusGroupProps } from '@thestralui/roving-focus';
import React from 'react';
export declare const RadioGroupItemFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    disabled?: boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const RadioGroupIndicatorFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
declare const RadioGroupFrameBase: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    orientation?: "horizontal" | "vertical" | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const RadioGroupFrame: WithDeclaredVariants<typeof RadioGroupFrameBase, 'orientation'>;
type RadioGroupIndicatorExtraProps = {
    forceMount?: boolean;
};
export type RadioGroupIndicatorProps = GetProps<typeof RadioGroupIndicatorFrame> & RadioGroupIndicatorExtraProps;
export declare const RadioGroupContext: React.Context<RadioGroupContextValue>;
export declare const RadioGroupItemContext: React.Context<RadioGroupItemContextValue>;
type RadioGroupItemExtraProps = {
    value: string;
    id?: string;
    labelledBy?: string;
    disabled?: boolean;
    activeStyle?: StylePiece;
    activeTheme?: string | null;
};
export type RadioGroupItemProps = GetProps<typeof RadioGroupItemFrame> & RadioGroupItemExtraProps;
type RadioGroupExtraProps = {
    dir?: RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core').NativeValue;
    accentColor?: string;
};
export type RadioGroupProps = GetProps<typeof RadioGroupFrame> & RadioGroupExtraProps;
export declare const RadioGroup: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, keyof RadioGroupExtraProps> & RadioGroupExtraProps, import("@thestralui/core").StackStyleBase, Omit<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, keyof RadioGroupExtraProps>, import("@thestralui/core").StaticConfigPublic>, {
    Item: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof RadioGroupItemExtraProps> & RadioGroupItemExtraProps, import("@thestralui/core").StackStyleBase, Omit<{
        disabled?: boolean | undefined;
    }, keyof RadioGroupItemExtraProps>, import("@thestralui/core").StaticConfigPublic>;
    Indicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount"> & RadioGroupIndicatorExtraProps, import("@thestralui/core").StackStyleBase, Omit<{}, "forceMount">, import("@thestralui/core").StaticConfigPublic>;
}>;
export {};
//# sourceMappingURL=RadioGroup.d.ts.map