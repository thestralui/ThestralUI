import { type NativeValue } from '@thestralui/core';
import { type RovingFocusGroupProps } from '@thestralui/roving-focus';
import type { GetProps, StylePiece, ThestralUIElement } from '@thestralui/web';
import * as React from 'react';
import type { LayoutRectangle } from '@thestralui/react-native-types';
export declare const TabsFrame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
export declare const TabsListFrame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof import("@thestralui/group").GroupExtraProps> & import("@thestralui/group").GroupExtraProps & {
    __scopeGroup?: import("@thestralui/create-context").Scope;
}, import("@thestralui/web").StackStyleBase, Omit<{}, "__scopeGroup" | keyof import("@thestralui/group").GroupExtraProps>, import("@thestralui/web").StaticConfigPublic>;
export declare const TabsTabFrame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {
    disabled?: boolean | undefined;
}, import("@thestralui/web").StaticConfigPublic>;
export declare const TabsContentFrame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
type TabsScopeProps = {
    __scopeTabs?: string;
};
type TabsFrameProps = GetProps<typeof TabsFrame>;
type TabsExtraProps<Tab = string> = TabsScopeProps & {
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    /** The value for the selected tab, if controlled */
    value?: string;
    /** The value of the tab to select by default, if uncontrolled */
    defaultValue?: Tab;
    /** A function called when a new tab is selected */
    onValueChange?: (value: Tab) => void;
    /**
     * The orientation the tabs are laid out.
     * Mainly so arrow navigation is done accordingly (left & right vs. up & down).
     * @defaultValue horizontal
     */
    orientation?: RovingFocusGroupProps['orientation'];
    /** The direction of navigation between tab triggers. */
    dir?: RovingFocusGroupProps['dir'];
    /**
     * Whether a tab is activated automatically or manually. Automatic activation is only
     * supported on web; native tabs always activate manually.
     * @defaultValue automatic
     */
    activationMode?: 'automatic' | 'manual';
};
export type TabsProps<Tab = string> = TabsFrameProps & TabsExtraProps<Tab>;
type TabsListExtraProps = TabsScopeProps & {
    /** Whether keyboard navigation loops after the first or last trigger. */
    loop?: boolean;
    /** Disables every trigger in the list. */
    disabled?: boolean;
};
export type TabsListProps = GetProps<typeof TabsListFrame> & TabsListExtraProps;
export type InteractionType = 'select' | 'focus' | 'hover';
export type TabLayout = LayoutRectangle;
export type TabsTriggerLayout = LayoutRectangle;
type TabsTabExtraProps = TabsScopeProps & {
    /** The value selected when this trigger is activated. */
    value: string;
    /** Reports the measured trigger rectangle for custom indicators. */
    onInteraction?: (type: InteractionType, layout: TabLayout | null) => void;
    /** Custom styles to apply while this trigger is selected. */
    activeStyle?: StylePiece;
    /** Theme to apply while this trigger is selected. */
    activeTheme?: string | null;
};
export type TabsTabProps = React.ComponentPropsWithoutRef<typeof TabsTabFrame> & TabsTabExtraProps;
type TabsContentExtraProps = TabsScopeProps & {
    /** The value that selects this content. */
    value: string;
    /** Mounts the content even when its value is not selected. */
    forceMount?: boolean;
};
export type TabsContentProps = GetProps<typeof TabsContentFrame> & TabsContentExtraProps;
export declare const TabsList: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof import("@thestralui/group").GroupExtraProps> & import("@thestralui/group").GroupExtraProps & {
    __scopeGroup?: import("@thestralui/create-context").Scope;
}, "__scopeTabs" | "disabled" | "loop"> & TabsScopeProps & {
    /** Whether keyboard navigation loops after the first or last trigger. */
    loop?: boolean;
    /** Disables every trigger in the list. */
    disabled?: boolean;
}, import("@thestralui/web").StackStyleBase, Omit<Omit<{}, "__scopeGroup" | keyof import("@thestralui/group").GroupExtraProps>, "__scopeTabs" | "disabled" | "loop">, import("@thestralui/web").StaticConfigPublic>;
export declare const TabsTab: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value"> & TabsScopeProps & {
    /** The value selected when this trigger is activated. */
    value: string;
    /** Reports the measured trigger rectangle for custom indicators. */
    onInteraction?: (type: InteractionType, layout: TabLayout | null) => void;
    /** Custom styles to apply while this trigger is selected. */
    activeStyle?: StylePiece;
    /** Theme to apply while this trigger is selected. */
    activeTheme?: string | null;
}, import("@thestralui/web").StackStyleBase, Omit<{
    disabled?: boolean | undefined;
}, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value">, import("@thestralui/web").StaticConfigPublic>;
export declare const TabsContent: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "forceMount" | "value"> & TabsScopeProps & {
    /** The value that selects this content. */
    value: string;
    /** Mounts the content even when its value is not selected. */
    forceMount?: boolean;
}, import("@thestralui/web").StackStyleBase, Omit<{}, "__scopeTabs" | "forceMount" | "value">, import("@thestralui/web").StaticConfigPublic>;
export declare const Tabs: import("@thestralui/helpers").Combined<import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activationMode" | "defaultValue" | "dir" | "native" | "onValueChange" | "orientation" | "value"> & TabsScopeProps & {
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    /** The value for the selected tab, if controlled */
    value?: string;
    /** The value of the tab to select by default, if uncontrolled */
    defaultValue?: string | undefined;
    /** A function called when a new tab is selected */
    onValueChange?: ((value: string) => void) | undefined;
    /**
     * The orientation the tabs are laid out.
     * Mainly so arrow navigation is done accordingly (left & right vs. up & down).
     * @defaultValue horizontal
     */
    orientation?: RovingFocusGroupProps['orientation'];
    /** The direction of navigation between tab triggers. */
    dir?: RovingFocusGroupProps['dir'];
    /**
     * Whether a tab is activated automatically or manually. Automatic activation is only
     * supported on web; native tabs always activate manually.
     * @defaultValue automatic
     */
    activationMode?: 'automatic' | 'manual';
}, import("@thestralui/web").StackStyleBase, Omit<{}, "__scopeTabs" | "activationMode" | "defaultValue" | "dir" | "native" | "onValueChange" | "orientation" | "value">, import("@thestralui/web").StaticConfigPublic>, {
    Frame: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/web").StackStyleBase, {}, import("@thestralui/web").StaticConfigPublic>;
    List: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeGroup" | keyof import("@thestralui/group").GroupExtraProps> & import("@thestralui/group").GroupExtraProps & {
        __scopeGroup?: import("@thestralui/create-context").Scope;
    }, "__scopeTabs" | "disabled" | "loop"> & TabsScopeProps & {
        /** Whether keyboard navigation loops after the first or last trigger. */
        loop?: boolean;
        /** Disables every trigger in the list. */
        disabled?: boolean;
    }, import("@thestralui/web").StackStyleBase, Omit<Omit<{}, "__scopeGroup" | keyof import("@thestralui/group").GroupExtraProps>, "__scopeTabs" | "disabled" | "loop">, import("@thestralui/web").StaticConfigPublic>;
    Tab: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value"> & TabsScopeProps & {
        /** The value selected when this trigger is activated. */
        value: string;
        /** Reports the measured trigger rectangle for custom indicators. */
        onInteraction?: (type: InteractionType, layout: TabLayout | null) => void;
        /** Custom styles to apply while this trigger is selected. */
        activeStyle?: StylePiece;
        /** Theme to apply while this trigger is selected. */
        activeTheme?: string | null;
    }, import("@thestralui/web").StackStyleBase, Omit<{
        disabled?: boolean | undefined;
    }, "__scopeTabs" | "activeStyle" | "activeTheme" | "onInteraction" | "value">, import("@thestralui/web").StaticConfigPublic>;
    Content: import("@thestralui/web").ThestralUIComponent<import("@thestralui/web").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "__scopeTabs" | "forceMount" | "value"> & TabsScopeProps & {
        /** The value that selects this content. */
        value: string;
        /** Mounts the content even when its value is not selected. */
        forceMount?: boolean;
    }, import("@thestralui/web").StackStyleBase, Omit<{}, "__scopeTabs" | "forceMount" | "value">, import("@thestralui/web").StaticConfigPublic>;
}>;
export {};
//# sourceMappingURL=Tabs.d.ts.map