import type { FrameFocusCaptureProps, GetProps, NativeValue, OnTransition, ThestralUIElement, ViewProps } from '@thestralui/core';
import type { DismissableProps } from '@thestralui/dismissable';
import type { FocusScopeProps } from '@thestralui/focus-scope';
import type { YStackProps } from '@thestralui/stacks';
import * as React from 'react';
export type DialogScopes = string;
type ScopedProps<P> = P & {
    scope?: DialogScopes;
};
type DialogProps = ScopedProps<{
    /** Host the content in the platform's own presentation window. */
    native?: NativeValue<'mobile' | 'ios' | 'android'>;
    /** Allow dismissal from system Back and outside taps. */
    cancelable?: boolean;
    children?: React.ReactNode;
    open?: boolean;
    defaultOpen?: boolean;
    /**
     * When true, children never un-mount, otherwise they mount on open.
     *
     * @default false
     */
    keepChildrenMounted?: boolean;
    onOpenChange?(open: boolean): void;
    modal?: boolean;
    /**
     * Used to disable the remove scroll functionality when open
     */
    disableRemoveScroll?: boolean;
    /**
     * Called when the dialog open/close animation completes.
     */
    onAnimationComplete?: (info: {
        open: boolean;
    }) => void;
}>;
type DialogContextValue = {
    native?: boolean;
    cancelable?: boolean;
    forceMount?: boolean;
    keepChildrenMounted?: boolean;
    disableRemoveScroll?: boolean;
    hasPresentParts: boolean;
    setPartPresence(id: string, present: boolean): void;
    triggerRef: React.RefObject<ThestralUIElement | null>;
    contentRef: React.RefObject<ThestralUIElement | null>;
    contentId: string;
    titleId: string;
    descriptionId: string;
    titlePresent: boolean;
    descriptionPresent: boolean;
    setTitlePresent(present: boolean): void;
    setDescriptionPresent(present: boolean): void;
    onOpenToggle(): void;
    open: Exclude<DialogProps['open'], void | null>;
    onOpenChange: Exclude<DialogProps['onOpenChange'], void | null>;
    modal: Exclude<DialogProps['modal'], void | null>;
    dialogScope: DialogScopes;
    adaptScope: string;
    onAnimationComplete?: DialogProps['onAnimationComplete'];
};
export declare const DialogContext: import("@thestralui/core").StyledContext<DialogContextValue, never>;
export declare const useDialogContext: (scope?: string) => DialogContextValue, DialogProvider: React.Provider<DialogContextValue> & React.ProviderExoticComponent<Partial<DialogContextValue> & {
    children?: React.ReactNode;
    scope?: string;
}>;
type DialogTriggerProps = ScopedProps<ViewProps>;
declare const DialogTrigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: DialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
type DialogPortalProps = ScopedProps<YStackProps & {
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
}>;
export declare const DialogPortalFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
declare const DialogPortal: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, DialogPortalProps>;
export declare const DialogOverlayFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    open?: boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
export type DialogOverlayExtraProps = ScopedProps<{
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
}>;
type DialogOverlayProps = YStackProps & DialogOverlayExtraProps;
declare const DialogOverlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount" | "scope"> & {
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
} & {
    scope?: DialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "forceMount" | "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const DialogContentFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {
    bordered?: boolean | undefined;
    elevate?: boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
type DialogContentFrameProps = Omit<GetProps<typeof DialogContentFrame>, keyof FrameFocusCaptureProps>;
type DialogContentExtraProps = ScopedProps<Omit<DialogContentImplExtraProps, 'context'>>;
type DialogContentProps = DialogContentFrameProps & DialogContentExtraProps;
declare const DialogContent: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "branches" | "children" | "disableOutsidePointerEvents" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | "trapFocus" | keyof FrameFocusCaptureProps> & Omit<DialogContentImplExtraProps, "context"> & {
    scope?: DialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{
    bordered?: boolean | undefined;
    elevate?: boolean | undefined;
}, "branches" | "children" | "disableOutsidePointerEvents" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | "trapFocus" | keyof FrameFocusCaptureProps>, import("@thestralui/core").StaticConfigPublic>;
type DialogContentImplExtraProps = Omit<DismissableProps, 'onDismiss' | 'onPointerDownCapture' | keyof FrameFocusCaptureProps> & FrameFocusCaptureProps & {
    /**
     * When `true`, focus cannot escape the `Content` via keyboard,
     * pointer, or a programmatic focus.
     * @defaultValue false
     */
    trapFocus?: FocusScopeProps['trapped'];
    /**
     * Event handler called when auto-focusing on open.
     * Can be canceled.
     */
    onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus'];
    /**
     * Event handler called when auto-focusing on close.
     * Can be canceled.
     */
    onCloseAutoFocus?: FocusScopeProps['onUnmountAutoFocus'];
    context: DialogContextValue;
    onTransition?: OnTransition;
};
declare const DialogTitleFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
    size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
    unstyled?: boolean | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
type DialogTitleExtraProps = ScopedProps<{}>;
type DialogTitleProps = DialogTitleExtraProps & GetProps<typeof DialogTitleFrame>;
declare const DialogTitle: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").TextNonStyleProps, "scope"> & {
    scope?: DialogScopes;
}, import("@thestralui/core").TextStylePropsBase, Omit<{
    size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
    unstyled?: boolean | undefined;
}, "scope">, import("@thestralui/core").StaticConfigPublic>;
declare const DialogDescriptionFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, import("@thestralui/core").TextNonStyleProps, import("@thestralui/core").TextStylePropsBase, {
    size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
}, import("@thestralui/core").StaticConfigPublic>;
type DialogDescriptionExtraProps = ScopedProps<{}>;
type DialogDescriptionProps = DialogDescriptionExtraProps & GetProps<typeof DialogDescriptionFrame>;
declare const DialogDescription: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").TextNonStyleProps, "scope"> & {
    scope?: DialogScopes;
}, import("@thestralui/core").TextStylePropsBase, Omit<{
    size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
}, "scope">, import("@thestralui/core").StaticConfigPublic>;
declare const DialogCloseFrame: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, import("@thestralui/core").RNThestralUIViewNonStyleProps, import("@thestralui/core").StackStyleBase, {}, import("@thestralui/core").StaticConfigPublic>;
export type DialogCloseExtraProps = ScopedProps<{
    displayWhenAdapted?: boolean;
}>;
type DialogCloseProps = GetProps<typeof DialogCloseFrame> & DialogCloseExtraProps;
declare const DialogClose: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope"> & {
    displayWhenAdapted?: boolean;
} & {
    scope?: DialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope">, import("@thestralui/core").StaticConfigPublic>;
declare const DialogWarningProvider: (props: {
    contentName: string;
    titleName: string;
    docsSlug: string;
} & {
    children: React.ReactNode;
}) => React.JSX.Element;
declare const Dialog: import("@thestralui/helpers").Combined<(props: DialogProps) => React.JSX.Element, {
    Trigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: DialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Portal: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, DialogPortalProps>;
    Overlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount" | "scope"> & {
        /**
         * Used to force mounting when more control is needed. Useful when
         * controlling animation with React animation libraries.
         */
        forceMount?: boolean;
    } & {
        scope?: DialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "forceMount" | "scope">, import("@thestralui/core").StaticConfigPublic>;
    Content: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "branches" | "children" | "disableOutsidePointerEvents" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | "trapFocus" | keyof FrameFocusCaptureProps> & Omit<DialogContentImplExtraProps, "context"> & {
        scope?: DialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        bordered?: boolean | undefined;
        elevate?: boolean | undefined;
    }, "branches" | "children" | "disableOutsidePointerEvents" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | "trapFocus" | keyof FrameFocusCaptureProps>, import("@thestralui/core").StaticConfigPublic>;
    Title: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").TextNonStyleProps, "scope"> & {
        scope?: DialogScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{
        size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
        unstyled?: boolean | undefined;
    }, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Description: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").TextNonStyleProps, "scope"> & {
        scope?: DialogScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{
        size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
    }, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Close: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope"> & {
        displayWhenAdapted?: boolean;
    } & {
        scope?: DialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope">, import("@thestralui/core").StaticConfigPublic>;
    FocusScope: (props: import("@thestralui/focus-scope/types/types").ScopedProps<import("@thestralui/focus-scope").FocusScopeControllerProps>) => React.JSX.Element;
    Adapt: import("@thestralui/helpers").Combined<(props: import("@thestralui/adapt").AdaptProps) => React.JSX.Element, {
        Contents: typeof import("@thestralui/adapt").AdaptContents;
    }>;
}>;
export { Dialog, DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger, DialogWarningProvider, };
export type { DialogCloseProps, DialogContentProps, DialogDescriptionProps, DialogOverlayProps, DialogPortalProps, DialogProps, DialogTitleProps, DialogTriggerProps, };
//# sourceMappingURL=Dialog.d.ts.map