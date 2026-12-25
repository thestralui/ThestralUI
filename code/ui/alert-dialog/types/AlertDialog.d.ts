import type { ThestralUIElement } from '@thestralui/core';
import type { DialogCloseProps, DialogContentProps, DialogDescriptionProps, DialogOverlayExtraProps, DialogOverlayProps, DialogPortalProps, DialogProps, DialogTitleProps, DialogTriggerProps } from '@thestralui/dialog';
import * as React from 'react';
export type AlertDialogScopes = string;
type ScopedProps<P> = Omit<P, 'scope'> & {
    scope?: AlertDialogScopes;
};
type AlertDialogProps = ScopedProps<DialogProps> & {
    native?: boolean;
};
type AlertDialogTriggerProps = ScopedProps<DialogTriggerProps>;
declare const AlertDialogTrigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<DialogTriggerProps, "scope"> & {
    scope?: AlertDialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
type AlertDialogPortalProps = ScopedProps<DialogPortalProps>;
declare const AlertDialogPortal: React.FC<AlertDialogPortalProps>;
type AlertDialogOverlayExtraProps = ScopedProps<{}> & DialogOverlayExtraProps;
type AlertDialogOverlayProps = AlertDialogOverlayExtraProps & DialogOverlayProps;
declare const AlertDialogOverlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<{}, "scope"> & {
    scope?: AlertDialogScopes;
} & {
    forceMount?: boolean;
} & {
    scope?: import("@thestralui/dialog").DialogScopes;
} & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps>, import("@thestralui/core").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "forceMount" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
type AlertDialogContentProps = ScopedProps<Omit<DialogContentProps, 'onPointerDownOutside' | 'onInteractOutside'>>;
declare const AlertDialogContent: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "bordered" | "branches" | "disableOutsidePointerEvents" | "elevate" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onOpenAutoFocus" | "scope" | "trapFocus" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<Omit<DialogContentProps, "onInteractOutside" | "onPointerDownOutside">, "scope"> & {
    scope?: AlertDialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{
    bordered?: boolean | undefined;
    elevate?: boolean | undefined;
}, "bordered" | "branches" | "disableOutsidePointerEvents" | "elevate" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onOpenAutoFocus" | "scope" | "trapFocus" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
type AlertDialogTitleProps = ScopedProps<DialogTitleProps>;
declare const AlertDialogTitle: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope" | "size" | "unstyled" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase> & Omit<DialogTitleProps, "scope"> & {
    scope?: AlertDialogScopes;
}, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope" | "size" | "unstyled" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase>, import("@thestralui/core").StaticConfigPublic>;
type AlertDialogDescriptionProps = ScopedProps<DialogDescriptionProps>;
declare const AlertDialogDescription: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope" | "size" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase> & Omit<DialogDescriptionProps, "scope"> & {
    scope?: AlertDialogScopes;
}, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope" | "size" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase>, import("@thestralui/core").StaticConfigPublic>;
type AlertDialogActionProps = ScopedProps<DialogCloseProps>;
declare const AlertDialogAction: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<DialogCloseProps, "scope"> & {
    scope?: AlertDialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
type AlertDialogCancelProps = ScopedProps<DialogCloseProps>;
declare const AlertDialogCancel: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<DialogCloseProps, "scope"> & {
    scope?: AlertDialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
type AlertDialogDestructiveProps = ScopedProps<DialogCloseProps>;
declare const AlertDialogDestructive: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<DialogCloseProps, "scope"> & {
    scope?: AlertDialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
declare const AlertDialog: import("@thestralui/helpers").Combined<React.FC<AlertDialogProps>, {
    Trigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<DialogTriggerProps, "scope"> & {
        scope?: AlertDialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope" | keyof import("@thestralui/core").StackNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Portal: React.FC<AlertDialogPortalProps>;
    Overlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<{}, "scope"> & {
        scope?: AlertDialogScopes;
    } & {
        forceMount?: boolean;
    } & {
        scope?: import("@thestralui/dialog").DialogScopes;
    } & Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, never> & Omit<import("@thestralui/core").WithThemeValues<Omit<import("@thestralui/core").StackStyleBase, never>> & import("@thestralui/core").WithFlatVariantValues<{}> & import("@thestralui/core").WithShorthands<import("@thestralui/core").WithThemeValues<import("@thestralui/core").StackStyleBase>>, keyof import("@thestralui/core").RNThestralUIViewNonStyleProps>, import("@thestralui/core").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "forceMount" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Content: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "bordered" | "branches" | "disableOutsidePointerEvents" | "elevate" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onOpenAutoFocus" | "scope" | "trapFocus" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<Omit<DialogContentProps, "onInteractOutside" | "onPointerDownOutside">, "scope"> & {
        scope?: AlertDialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        bordered?: boolean | undefined;
        elevate?: boolean | undefined;
    }, "bordered" | "branches" | "disableOutsidePointerEvents" | "elevate" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onOpenAutoFocus" | "scope" | "trapFocus" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Action: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<DialogCloseProps, "scope"> & {
        scope?: AlertDialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Cancel: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<DialogCloseProps, "scope"> & {
        scope?: AlertDialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Destructive: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase> & Omit<DialogCloseProps, "scope"> & {
        scope?: AlertDialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope" | keyof import("@thestralui/core").RNThestralUIViewNonStyleProps | keyof import("@thestralui/core").StackStyleBase>, import("@thestralui/core").StaticConfigPublic>;
    Title: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope" | "size" | "unstyled" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase> & Omit<DialogTitleProps, "scope"> & {
        scope?: AlertDialogScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope" | "size" | "unstyled" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase>, import("@thestralui/core").StaticConfigPublic>;
    Description: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").RNThestralUITextNonStyleProps, "scope" | "size" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase> & Omit<DialogDescriptionProps, "scope"> & {
        scope?: AlertDialogScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{}, "scope" | "size" | keyof import("@thestralui/core").TextNonStyleProps | keyof import("@thestralui/core").TextStylePropsBase>, import("@thestralui/core").StaticConfigPublic>;
}>;
export { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogDestructive, AlertDialogContent, AlertDialogDescription, AlertDialogOverlay, AlertDialogPortal, AlertDialogTitle, AlertDialogTrigger, };
export type { AlertDialogActionProps, AlertDialogCancelProps, AlertDialogDestructiveProps, AlertDialogContentProps, AlertDialogDescriptionProps, AlertDialogOverlayProps, AlertDialogPortalProps, AlertDialogProps, AlertDialogTitleProps, AlertDialogTriggerProps, };
//# sourceMappingURL=AlertDialog.d.ts.map