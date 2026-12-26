import { type ComponentSize } from '@thestralui/core';
import { type SelectProps as SelectBehaviorProps, type SelectScopedProps } from '@thestralui/select';
export type SelectSize = ComponentSize | boolean;
export declare const SelectTrigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("@thestralui/select").SelectScopes;
}, import("@thestralui/core").StackStyleBase, {
    size?: SelectSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectValue: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "placeholder" | "scope" | "separator"> & {
    placeholder?: React.ReactNode;
    separator?: string;
} & {
    scope?: import("@thestralui/select").SelectScopes;
}, import("@thestralui/core").TextStylePropsBase, {
    size?: SelectSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectIcon: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    size?: SelectSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectGroup: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("@thestralui/select").SelectScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectLabel: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
    scope?: import("@thestralui/select").SelectScopes;
}, import("@thestralui/core").TextStylePropsBase, {
    size?: SelectSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectItem: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope" | keyof import("@thestralui/select").SelectItemExtraProps> & import("@thestralui/select").SelectItemExtraProps & {
    scope?: import("@thestralui/select").SelectScopes;
}, import("@thestralui/core").StackStyleBase, {
    size?: SelectSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectItemText: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
    scope?: import("@thestralui/select").SelectScopes;
}, import("@thestralui/core").TextStylePropsBase, {
    size?: SelectSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectItemIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: string;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("@thestralui/select").SelectScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectViewport: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "disableScroll" | "scope" | "size"> & {
    size?: string | boolean;
    disableScroll?: boolean;
} & {
    scope?: import("@thestralui/select").SelectScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "disableScroll" | "scope" | "size">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectScrollUpButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("@thestralui/select").SelectScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectScrollDownButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: import("@thestralui/select").SelectScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const SelectSeparator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type SelectRootProps<Value extends string, Multiple extends boolean | undefined = false> = Omit<SelectScopedProps<SelectBehaviorProps<Value, Multiple>>, 'size'> & {
    size?: SelectSize;
};
export declare function SelectRoot<Value extends string = string, Multiple extends boolean | undefined = false>({ size, ...props }: SelectRootProps<Value, Multiple>): import("react").JSX.Element;
export declare const selectParts: {
    Adapt: import("@thestralui/core").Combined<(props: import("@thestralui/adapt").AdaptProps) => React.JSX.Element, {
        Contents: typeof import("@thestralui/adapt").AdaptContents;
    }>;
    Content: ({ children, scope, onEscapeKeyDown, onPointerDownOutside, onFocusOutside, onInteractOutside, ...focusScopeProps }: import("@thestralui/select").SelectContentProps & import("@thestralui/focus-scope").FocusScopeProps) => import("react").JSX.Element | null;
    FocusScope: (props: import("@thestralui/focus-scope").FocusScopeControllerProps) => React.JSX.Element;
    Group: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Icon: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Indicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Item: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope" | keyof import("@thestralui/select").SelectItemExtraProps> & import("@thestralui/select").SelectItemExtraProps & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    ItemIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: string;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ItemText: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Label: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    ScrollDownButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ScrollUpButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Separator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
    Trigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Value: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "placeholder" | "scope" | "separator"> & {
        placeholder?: React.ReactNode;
        separator?: string;
    } & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Viewport: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "disableScroll" | "scope" | "size"> & {
        size?: string | boolean;
        disableScroll?: boolean;
    } & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "disableScroll" | "scope" | "size">, import("@thestralui/core").StaticConfigPublic>;
};
export declare const Select: import("@thestralui/core").Combined<typeof SelectRoot, {
    Adapt: import("@thestralui/core").Combined<(props: import("@thestralui/adapt").AdaptProps) => React.JSX.Element, {
        Contents: typeof import("@thestralui/adapt").AdaptContents;
    }>;
    Content: ({ children, scope, onEscapeKeyDown, onPointerDownOutside, onFocusOutside, onInteractOutside, ...focusScopeProps }: import("@thestralui/select").SelectContentProps & import("@thestralui/focus-scope").FocusScopeProps) => import("react").JSX.Element | null;
    FocusScope: (props: import("@thestralui/focus-scope").FocusScopeControllerProps) => React.JSX.Element;
    Group: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Icon: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Indicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Item: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope" | keyof import("@thestralui/select").SelectItemExtraProps> & import("@thestralui/select").SelectItemExtraProps & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    ItemIndicator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: string;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ItemText: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Label: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    ScrollDownButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    ScrollUpButton: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Separator: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
    Trigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Value: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "placeholder" | "scope" | "separator"> & {
        placeholder?: React.ReactNode;
        separator?: string;
    } & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").TextStylePropsBase, {
        size?: SelectSize | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Viewport: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "disableScroll" | "scope" | "size"> & {
        size?: string | boolean;
        disableScroll?: boolean;
    } & {
        scope?: import("@thestralui/select").SelectScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "disableScroll" | "scope" | "size">, import("@thestralui/core").StaticConfigPublic>;
    Root: typeof SelectRoot;
}>;
//# sourceMappingURL=Select.d.ts.map