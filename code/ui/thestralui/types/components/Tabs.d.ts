import { type ComponentSize } from '@thestralui/core';
export type TabsSize = ComponentSize | boolean;
export declare const TabsFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activationMode" | "defaultValue" | "dir" | "native" | "onValueChange" | "orientation" | "value"> & {
    __scopeTabs?: string;
} & {
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    value?: string;
    defaultValue?: string | undefined;
    onValueChange?: ((value: string) => void) | undefined;
    orientation?: import("@thestralui/roving-focus").RovingFocusGroupProps['orientation'];
    dir?: import("@thestralui/roving-focus").RovingFocusGroupProps['dir'];
    activationMode?: 'automatic' | 'manual';
}, import("@thestralui/core").StackStyleBase, {
    size?: TabsSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const TabsList: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof import("@thestralui/group").GroupExtraProps> & import("@thestralui/group").GroupExtraProps & {
    __scopeGroup?: import("@thestralui/create-context").Scope;
}, "__scopeTabs" | "disabled" | "loop"> & {
    __scopeTabs?: string;
} & {
    loop?: boolean;
    disabled?: boolean;
}, import("@thestralui/core").StackStyleBase, Omit<Omit<{}, "__scopeGroup" | keyof import("@thestralui/group").GroupExtraProps>, "__scopeTabs" | "disabled" | "loop">, import("@thestralui/core").StaticConfigPublic>;
export declare const TabsTab: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value"> & {
    __scopeTabs?: string;
} & {
    value: string;
    onInteraction?: (type: import("@thestralui/tabs").InteractionType, layout: import("@thestralui/tabs").TabLayout | null) => void;
    activeStyle?: import("@thestralui/core").StylePiece;
    activeTheme?: string | null;
}, import("@thestralui/core").StackStyleBase, {
    disabled?: boolean | undefined;
    size?: TabsSize | undefined;
    unstyled?: boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export declare const TabsContent: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "forceMount" | "value"> & {
    __scopeTabs?: string;
} & {
    value: string;
    forceMount?: boolean;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "__scopeTabs" | "forceMount" | "value">, import("@thestralui/core").StaticConfigPublic>;
export declare const Tabs: import("@thestralui/core").Combined<import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activationMode" | "defaultValue" | "dir" | "native" | "onValueChange" | "orientation" | "value"> & {
    __scopeTabs?: string;
} & {
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    value?: string;
    defaultValue?: string | undefined;
    onValueChange?: ((value: string) => void) | undefined;
    orientation?: import("@thestralui/roving-focus").RovingFocusGroupProps['orientation'];
    dir?: import("@thestralui/roving-focus").RovingFocusGroupProps['dir'];
    activationMode?: 'automatic' | 'manual';
}, import("@thestralui/core").StackStyleBase, {
    size?: TabsSize | undefined;
}, import("@thestralui/core").StaticConfigPublic>, {
    Frame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
    List: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof import("@thestralui/group").GroupExtraProps> & import("@thestralui/group").GroupExtraProps & {
        __scopeGroup?: import("@thestralui/create-context").Scope;
    }, "__scopeTabs" | "disabled" | "loop"> & {
        __scopeTabs?: string;
    } & {
        loop?: boolean;
        disabled?: boolean;
    }, import("@thestralui/core").StackStyleBase, Omit<Omit<{}, "__scopeGroup" | keyof import("@thestralui/group").GroupExtraProps>, "__scopeTabs" | "disabled" | "loop">, import("@thestralui/core").StaticConfigPublic>;
    Tab: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value"> & {
        __scopeTabs?: string;
    } & {
        value: string;
        onInteraction?: (type: import("@thestralui/tabs").InteractionType, layout: import("@thestralui/tabs").TabLayout | null) => void;
        activeStyle?: import("@thestralui/core").StylePiece;
        activeTheme?: string | null;
    }, import("@thestralui/core").StackStyleBase, {
        disabled?: boolean | undefined;
        size?: TabsSize | undefined;
        unstyled?: boolean | undefined;
    }, import("@thestralui/core").StaticConfigPublic>;
    Content: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "forceMount" | "value"> & {
        __scopeTabs?: string;
    } & {
        value: string;
        forceMount?: boolean;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "__scopeTabs" | "forceMount" | "value">, import("@thestralui/core").StaticConfigPublic>;
}>;
//# sourceMappingURL=Tabs.d.ts.map