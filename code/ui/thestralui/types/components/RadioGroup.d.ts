import { type ComponentSize, type GetProps } from '@thestralui/core';
export type RadioGroupSize = ComponentSize | boolean;
export declare const RadioGroupFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, keyof {
    dir?: import("@thestralui/roving-focus").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core').NativeValue;
    accentColor?: string;
}> & {
    dir?: import("@thestralui/roving-focus").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core').NativeValue;
    accentColor?: string;
}, import("@thestralui/core").StackStyleBase, Omit<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, keyof {
    dir?: import("@thestralui/roving-focus").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core').NativeValue;
    accentColor?: string;
}>, import("@thestralui/core").StaticConfigPublic>;
export declare const RadioGroupItem: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof {
    value: string;
    id?: string;
    labelledBy?: string;
    disabled?: boolean;
    activeStyle?: import("@thestralui/core").StylePiece;
    activeTheme?: string | null;
}> & {
    value: string;
    id?: string;
    labelledBy?: string;
    disabled?: boolean;
    activeStyle?: import("@thestralui/core").StylePiece;
    activeTheme?: string | null;
}, import("@thestralui/core").StackStyleBase, {
    disabled?: boolean | undefined;
    size?: RadioGroupSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const RadioGroupIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount"> & {
    forceMount?: boolean;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "forceMount">, import("@thestralui/core").StaticConfigPublic>;
export declare const RadioGroup: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps & {
    orientation?: import("@thestralui/core").FlatClauseString | NonNullable<"horizontal" | "vertical" | undefined> | import("@thestralui/core").FlatStyleObject<NonNullable<"horizontal" | "vertical" | undefined>> | undefined;
}, keyof {
    dir?: import("@thestralui/roving-focus").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core').NativeValue;
    accentColor?: string;
}> & {
    dir?: import("@thestralui/roving-focus").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core').NativeValue;
    accentColor?: string;
}, import("@thestralui/core").StackStyleBase, Omit<Omit<{
    orientation?: "horizontal" | "vertical" | undefined;
}, "orientation">, keyof {
    dir?: import("@thestralui/roving-focus").RovingFocusGroupProps['dir'];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    required?: boolean;
    disabled?: boolean;
    name?: string;
    native?: import('@thestralui/core').NativeValue;
    accentColor?: string;
}>, import("@thestralui/core").StaticConfigPublic>, {
    Item: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof {
        value: string;
        id?: string;
        labelledBy?: string;
        disabled?: boolean;
        activeStyle?: import("@thestralui/core").StylePiece;
        activeTheme?: string | null;
    }> & {
        value: string;
        id?: string;
        labelledBy?: string;
        disabled?: boolean;
        activeStyle?: import("@thestralui/core").StylePiece;
        activeTheme?: string | null;
    }, import("@thestralui/core").StackStyleBase, {
        disabled?: boolean | undefined;
        size?: RadioGroupSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Indicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount"> & {
        forceMount?: boolean;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "forceMount">, import("@thestralui/core").StaticConfigPublic>;
}>;
export type RadioGroupProps = GetProps<typeof RadioGroup>;
//# sourceMappingURL=RadioGroup.d.ts.map