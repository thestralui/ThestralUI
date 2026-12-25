import type { GetProps } from '@thestralui/core';
import * as React from 'react';
import { SelectContent } from './SelectContent.js';
import type { SelectProps, SelectScopedProps, SelectValueForMode } from './types.js';
export type SelectValue<Value extends string = string, Multiple extends boolean | undefined = false> = SelectValueForMode<Value, Multiple>;
export declare const SelectValueFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").RNThestralUITextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type SelectValueExtraProps = SelectScopedProps<{
    placeholder?: React.ReactNode;
    separator?: string;
}>;
export type SelectValueProps = GetProps<typeof SelectValueFrame> & SelectValueExtraProps;
export declare const SelectValue: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "placeholder" | "scope" | "separator"> & {
    placeholder?: React.ReactNode;
    separator?: string;
} & {
    scope?: import("./types.js").SelectScopes;
}, import("@thestralui/core").TextStylePropsBase, Omit<{}, "placeholder" | "scope" | "separator">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectIcon: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectItemIndicatorFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type SelectItemIndicatorProps = SelectScopedProps<GetProps<typeof SelectItemIndicatorFrame>>;
export declare const SelectItemIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: string;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectIndicatorFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type SelectIndicatorProps = GetProps<typeof SelectIndicatorFrame>;
export declare const SelectIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./types.js").SelectScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectGroupFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectGroup: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("./types.js").SelectScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectLabelFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").RNThestralUITextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type SelectLabelProps = SelectScopedProps<GetProps<typeof SelectLabelFrame>>;
export declare const SelectLabel: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
    scope?: import("./types.js").SelectScopes;
}, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectSeparator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export declare function SelectRoot<Value extends string = string, Multiple extends boolean | undefined = false>(props: SelectScopedProps<SelectProps<Value, Multiple>>): React.JSX.Element;
export declare const Select: import("@thestralui/helpers").Combined<typeof SelectRoot, {
    Root: typeof SelectRoot;
    Adapt: import("@thestralui/helpers").Combined<(props: import("@thestralui/adapt").AdaptProps) => React.JSX.Element, {
        Contents: typeof import("@thestralui/adapt").AdaptContents;
    }>;
    Content: typeof SelectContent;
    Group: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Icon: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
    Item: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope" | keyof import("./SelectItem.js").SelectItemExtraProps> & import("./SelectItem.js").SelectItemExtraProps & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope" | keyof import("./SelectItem.js").SelectItemExtraProps>, import("@thestralui/core").StaticConfigPublic>;
    ItemIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: string;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ItemText: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Label: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ScrollDownButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ScrollUpButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Separator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
    Trigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Value: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "placeholder" | "scope" | "separator"> & {
        placeholder?: React.ReactNode;
        separator?: string;
    } & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{}, "placeholder" | "scope" | "separator">, import("@thestralui/core").StaticConfigPublic>;
    Viewport: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "disableScroll" | "scope" | "size"> & {
        size?: string | boolean;
        disableScroll?: boolean;
    } & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "disableScroll" | "scope" | "size">, import("@thestralui/core").StaticConfigPublic>;
    Indicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./types.js").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    FocusScope: (props: import("@thestralui/focus-scope/types/types").ScopedProps<import("@thestralui/focus-scope").FocusScopeControllerProps>) => React.JSX.Element;
}>;
//# sourceMappingURL=Select.d.ts.map