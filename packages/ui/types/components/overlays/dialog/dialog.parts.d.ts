import type { FrameFocusCaptureProps } from '../../../styling/types/native-view.js';
import type { GetProps, OnTransition, ThestralUIElement } from '../../../styling/types/types.js';
import type { NativeValue } from '@thestralui/core/controls/platform';
import type { ViewProps } from '../../../styling/types/native-view.js';
import type { DismissableProps } from '../../../behaviors/layering/DismissableProps.js';
import type { FocusScopeProps } from '../../../behaviors/focus/scope/types.js';
import type { YStackProps } from '../../layout/stack/index.js';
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
export declare const DialogContext: import("../../../styling/types/types.js").StyledContext<DialogContextValue, never>;
export declare const useDialogContext: (scope?: string) => DialogContextValue, DialogProvider: React.Provider<DialogContextValue> & React.ProviderExoticComponent<Partial<DialogContextValue> & {
    children?: React.ReactNode;
    scope?: string;
}>;
type DialogTriggerProps = ScopedProps<ViewProps>;
declare const DialogTrigger: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
    scope?: DialogScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
type DialogPortalProps = ScopedProps<YStackProps & {
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
}>;
export declare const DialogPortalFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
declare const DialogPortal: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, DialogPortalProps>;
export declare const DialogOverlayFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    open?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
export type DialogOverlayExtraProps = ScopedProps<{
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
}>;
type DialogOverlayProps = YStackProps & DialogOverlayExtraProps;
declare const DialogOverlay: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "forceMount" | "scope"> & {
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries.
     */
    forceMount?: boolean;
} & {
    scope?: DialogScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "forceMount" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const DialogContentFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {
    bordered?: boolean | undefined;
    elevate?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
type DialogContentFrameProps = Omit<GetProps<typeof DialogContentFrame>, keyof FrameFocusCaptureProps>;
type DialogContentExtraProps = ScopedProps<Omit<DialogContentImplExtraProps, 'context' | 'trapFocus' | 'disableOutsidePointerEvents' | 'branches'>>;
type DialogContentProps = DialogContentFrameProps & DialogContentExtraProps;
declare const DialogContent: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "children" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | keyof FrameFocusCaptureProps> & Omit<DialogContentImplExtraProps, "branches" | "context" | "disableOutsidePointerEvents" | "trapFocus"> & {
    scope?: DialogScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    bordered?: boolean | undefined;
    elevate?: boolean | undefined;
}, "children" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | keyof FrameFocusCaptureProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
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
declare const DialogTitleFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
    unstyled?: boolean | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
type DialogTitleExtraProps = ScopedProps<{}>;
type DialogTitleProps = DialogTitleExtraProps & GetProps<typeof DialogTitleFrame>;
declare const DialogTitle: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, "scope"> & {
    scope?: DialogScopes;
}, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{
    size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
    unstyled?: boolean | undefined;
}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
declare const DialogDescriptionFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, import("../../../styling/types/types.js").TextNonStyleProps, import("../../../styling/types/types.js").TextStylePropsBase, {
    size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
}, import("../../../styling/types/types.js").StaticConfigPublic>;
type DialogDescriptionExtraProps = ScopedProps<{}>;
type DialogDescriptionProps = DialogDescriptionExtraProps & GetProps<typeof DialogDescriptionFrame>;
declare const DialogDescription: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, "scope"> & {
    scope?: DialogScopes;
}, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{
    size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
declare const DialogCloseFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export type DialogCloseExtraProps = ScopedProps<{
    displayWhenAdapted?: boolean;
}>;
type DialogCloseProps = GetProps<typeof DialogCloseFrame> & DialogCloseExtraProps;
declare const DialogClose: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope"> & {
    displayWhenAdapted?: boolean;
} & {
    scope?: DialogScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
declare const DialogWarningProvider: (props: {
    contentName: string;
    titleName: string;
    docsSlug: string;
} & {
    children: React.ReactNode;
}) => React.JSX.Element;
declare const Dialog: import("../../../styling/withStaticProperties.js").Combined<(props: DialogProps) => React.JSX.Element, {
    Trigger: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: DialogScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Portal: import("../../../runtime/refs/index.js").RefComponent<ThestralUIElement, DialogPortalProps>;
    Overlay: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "forceMount" | "scope"> & {
        /**
         * Used to force mounting when more control is needed. Useful when
         * controlling animation with React animation libraries.
         */
        forceMount?: boolean;
    } & {
        scope?: DialogScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "forceMount" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Content: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "children" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | keyof FrameFocusCaptureProps> & Omit<DialogContentImplExtraProps, "branches" | "context" | "disableOutsidePointerEvents" | "trapFocus"> & {
        scope?: DialogScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        bordered?: boolean | undefined;
        elevate?: boolean | undefined;
    }, "children" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | keyof FrameFocusCaptureProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
    Title: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, "scope"> & {
        scope?: DialogScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{
        size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
        unstyled?: boolean | undefined;
    }, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Description: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, "scope"> & {
        scope?: DialogScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{
        size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
    }, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Close: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope"> & {
        displayWhenAdapted?: boolean;
    } & {
        scope?: DialogScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    FocusScope: (props: import("../../../behaviors/focus/scope/FocusScopeController.js").FocusScopeControllerProps) => React.JSX.Element;
    Adapt: import("../../../styling/withStaticProperties.js").Combined<(props: import("../adapt/index.js").AdaptProps) => React.JSX.Element, {
        Contents: typeof import("../adapt/index.js").AdaptContents;
    }>;
}>;
export { Dialog, DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger, DialogWarningProvider, };
export type { DialogCloseProps, DialogContentProps, DialogDescriptionProps, DialogOverlayProps, DialogPortalProps, DialogProps, DialogTitleProps, DialogTriggerProps, };
//# sourceMappingURL=dialog.parts.d.ts.map