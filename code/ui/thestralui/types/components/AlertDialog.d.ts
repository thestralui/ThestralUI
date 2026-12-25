import { type ThestralUIElement } from '@thestralui/core';
import type * as React from 'react';
export declare const AlertDialogOverlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<{}, "scope"> & {
    scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
} & {
    forceMount?: boolean;
} & {
    scope?: import("@thestralui/dialog").DialogScopes;
} & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps>, import("@thestralui/core").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "forceMount" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
export declare const AlertDialogContent: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "bordered" | "branches" | "disableOutsidePointerEvents" | "elevate" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onOpenAutoFocus" | "scope" | "trapFocus" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<Omit<import("@thestralui/dialog").DialogContentProps, "onInteractOutside" | "onPointerDownOutside">, "scope"> & {
    scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{
    bordered?: boolean | undefined;
    elevate?: boolean | undefined;
}, "bordered" | "branches" | "disableOutsidePointerEvents" | "elevate" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onOpenAutoFocus" | "scope" | "trapFocus" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
export declare const AlertDialog: import("@thestralui/core").Combined<import("@thestralui/core").RefComponent<ThestralUIElement, Omit<import("@thestralui/dialog").DialogProps, "scope"> & {
    scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
} & {
    native?: boolean;
}>, {
    Trigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/dialog").DialogTriggerProps, "scope"> & {
        scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Portal: React.FC<import("@thestralui/alert-dialog").AlertDialogPortalProps>;
    Title: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope" | "size" | "unstyled" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase> & Omit<import("@thestralui/dialog").DialogTitleProps, "scope"> & {
        scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope" | "size" | "unstyled" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase>, import("@thestralui/core").StaticConfigPublic>;
    Description: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope" | "size" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase> & Omit<import("@thestralui/dialog").DialogDescriptionProps, "scope"> & {
        scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope" | "size" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase>, import("@thestralui/core").StaticConfigPublic>;
    Action: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/dialog").DialogCloseProps, "scope"> & {
        scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Cancel: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/dialog").DialogCloseProps, "scope"> & {
        scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Destructive: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<import("@thestralui/dialog").DialogCloseProps, "scope"> & {
        scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Overlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<{}, "scope"> & {
        scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
    } & {
        forceMount?: boolean;
    } & {
        scope?: import("@thestralui/dialog").DialogScopes;
    } & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps>, import("@thestralui/core").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "forceMount" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Content: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "bordered" | "branches" | "disableOutsidePointerEvents" | "elevate" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onOpenAutoFocus" | "scope" | "trapFocus" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<Omit<import("@thestralui/dialog").DialogContentProps, "onInteractOutside" | "onPointerDownOutside">, "scope"> & {
        scope?: import("@thestralui/alert-dialog").AlertDialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        bordered?: boolean | undefined;
        elevate?: boolean | undefined;
    }, "bordered" | "branches" | "disableOutsidePointerEvents" | "elevate" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onOpenAutoFocus" | "scope" | "trapFocus" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
}>;
//# sourceMappingURL=AlertDialog.d.ts.map