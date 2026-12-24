import { type ThestralUIElement } from '@thestralui/core';
import type * as React from 'react';
export declare const dialogOverlayStyles: {
    readonly backgroundColor: 'background';
};
export declare const dialogContentStyles: {
    readonly backgroundColor: 'background';
    readonly borderWidth: 1;
    readonly borderColor: 'border-color';
    readonly padding: '4';
    readonly borderRadius: '4';
    readonly elevate: true;
};
export declare const DialogOverlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount" | "scope"> & {
    forceMount?: boolean;
} & {
    scope?: import("@thestralui/dialog").DialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "forceMount" | "scope">, import("@thestralui/core").StaticConfigPublic>;
export declare const DialogContent: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "branches" | "children" | "disableOutsidePointerEvents" | "forceUnmount" | "onBlurCapture" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusCapture" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | "trapFocus"> & Omit<Omit<import("@thestralui/dismissable").DismissableProps, "onDismiss"> & {
    trapFocus?: import("@thestralui/focus-scope").FocusScopeProps['trapped'];
    onOpenAutoFocus?: import("@thestralui/focus-scope").FocusScopeProps['onMountAutoFocus'];
    onCloseAutoFocus?: import("@thestralui/focus-scope").FocusScopeProps['onUnmountAutoFocus'];
    context: {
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
        open: Exclude<import("@thestralui/dialog").DialogProps['open'], void | null>;
        onOpenChange: Exclude<import("@thestralui/dialog").DialogProps['onOpenChange'], void | null>;
        modal: Exclude<import("@thestralui/dialog").DialogProps['modal'], void | null>;
        dialogScope: import("@thestralui/dialog").DialogScopes;
        adaptScope: string;
        onAnimationComplete?: import("@thestralui/dialog").DialogProps['onAnimationComplete'];
    };
    onTransition?: import("@thestralui/core").OnTransition;
}, "context" | "onPointerDownCapture"> & {
    scope?: import("@thestralui/dialog").DialogScopes;
}, import("@thestralui/core").StackStyleBase, Omit<{
    bordered?: boolean | undefined;
    elevate?: boolean | undefined;
}, "branches" | "children" | "disableOutsidePointerEvents" | "forceUnmount" | "onBlurCapture" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusCapture" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | "trapFocus">, import("@thestralui/core").StaticConfigPublic>;
export declare const Dialog: import("@thestralui/core").Combined<import("@thestralui/core").RefComponent<ThestralUIElement, {
    native?: import("@thestralui/core").NativeValue<'mobile' | 'ios' | 'android'>;
    cancelable?: boolean;
    children?: React.ReactNode;
    open?: boolean;
    defaultOpen?: boolean;
    keepChildrenMounted?: boolean;
    onOpenChange?(open: boolean): void;
    modal?: boolean;
    disableRemoveScroll?: boolean;
    onAnimationComplete?: (info: {
        open: boolean;
    }) => void;
} & {
    scope?: import("@thestralui/dialog").DialogScopes;
} & import("@thestralui/core").RefProp<ThestralUIElement>>, {
    Trigger: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("@thestralui/dialog").DialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Portal: import("@thestralui/core").RefComponent<ThestralUIElement, import("@thestralui/dialog").DialogPortalProps>;
    Title: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").TextNonStyleProps, "scope"> & {
        scope?: import("@thestralui/dialog").DialogScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{
        size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
        unstyled?: boolean | undefined;
    }, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Description: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, import("@thestralui/core").ThestralUITextElement, Omit<import("@thestralui/core").TextNonStyleProps, "scope"> & {
        scope?: import("@thestralui/dialog").DialogScopes;
    }, import("@thestralui/core").TextStylePropsBase, Omit<{
        size?: import("@thestralui/get-font-sized").GetFontSizedInput | undefined;
    }, "scope">, import("@thestralui/core").StaticConfigPublic>;
    Close: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope"> & {
        displayWhenAdapted?: boolean;
    } & {
        scope?: import("@thestralui/dialog").DialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope">, import("@thestralui/core").StaticConfigPublic>;
    FocusScope: (props: import("@thestralui/focus-scope/types/types").ScopedProps<import("@thestralui/focus-scope").FocusScopeControllerProps>) => React.JSX.Element;
    Adapt: import("@thestralui/core").Combined<(props: import("@thestralui/adapt").AdaptProps) => React.JSX.Element, {
        Contents: typeof import("@thestralui/adapt").AdaptContents;
    }>;
    Overlay: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "forceMount" | "scope"> & {
        forceMount?: boolean;
    } & {
        scope?: import("@thestralui/dialog").DialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "forceMount" | "scope">, import("@thestralui/core").StaticConfigPublic>;
    Content: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, "branches" | "children" | "disableOutsidePointerEvents" | "forceUnmount" | "onBlurCapture" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusCapture" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | "trapFocus"> & Omit<Omit<import("@thestralui/dismissable").DismissableProps, "onDismiss"> & {
        trapFocus?: import("@thestralui/focus-scope").FocusScopeProps['trapped'];
        onOpenAutoFocus?: import("@thestralui/focus-scope").FocusScopeProps['onMountAutoFocus'];
        onCloseAutoFocus?: import("@thestralui/focus-scope").FocusScopeProps['onUnmountAutoFocus'];
        context: {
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
            open: Exclude<import("@thestralui/dialog").DialogProps['open'], void | null>;
            onOpenChange: Exclude<import("@thestralui/dialog").DialogProps['onOpenChange'], void | null>;
            modal: Exclude<import("@thestralui/dialog").DialogProps['modal'], void | null>;
            dialogScope: import("@thestralui/dialog").DialogScopes;
            adaptScope: string;
            onAnimationComplete?: import("@thestralui/dialog").DialogProps['onAnimationComplete'];
        };
        onTransition?: import("@thestralui/core").OnTransition;
    }, "context" | "onPointerDownCapture"> & {
        scope?: import("@thestralui/dialog").DialogScopes;
    }, import("@thestralui/core").StackStyleBase, Omit<{
        bordered?: boolean | undefined;
        elevate?: boolean | undefined;
    }, "branches" | "children" | "disableOutsidePointerEvents" | "forceUnmount" | "onBlurCapture" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusCapture" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | "trapFocus">, import("@thestralui/core").StaticConfigPublic>;
}>;
//# sourceMappingURL=Dialog.d.ts.map