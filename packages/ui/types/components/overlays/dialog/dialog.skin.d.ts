import { Dialog as UiDialog } from './index.js';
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
export declare const DialogOverlay: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "forceMount" | "scope"> & {
    forceMount?: boolean;
} & {
    scope?: import("./dialog.parts.js").DialogScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    open?: boolean | undefined;
}, "forceMount" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
export declare const DialogContent: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "children" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | keyof import("../../../styling/types/native-view.js").FrameFocusCaptureProps> & Omit<Omit<import("../../../behaviors/layering/DismissableProps.js").DismissableProps, "onDismiss" | "onPointerDownCapture" | keyof import("../../../styling/types/native-view.js").FrameFocusCaptureProps> & import("../../../styling/types/native-view.js").FrameFocusCaptureProps & {
    trapFocus?: import("../../../behaviors/focus/scope/types.js").FocusScopeProps['trapped'];
    onOpenAutoFocus?: import("../../../behaviors/focus/scope/types.js").FocusScopeProps['onMountAutoFocus'];
    onCloseAutoFocus?: import("../../../behaviors/focus/scope/types.js").FocusScopeProps['onUnmountAutoFocus'];
    context: {
        native?: boolean;
        cancelable?: boolean;
        forceMount?: boolean;
        keepChildrenMounted?: boolean;
        disableRemoveScroll?: boolean;
        hasPresentParts: boolean;
        setPartPresence(id: string, present: boolean): void;
        triggerRef: React.RefObject<import("../../../styling/types/types.js").ThestralUIElement | null>;
        contentRef: React.RefObject<import("../../../styling/types/types.js").ThestralUIElement | null>;
        contentId: string;
        titleId: string;
        descriptionId: string;
        titlePresent: boolean;
        descriptionPresent: boolean;
        setTitlePresent(present: boolean): void;
        setDescriptionPresent(present: boolean): void;
        onOpenToggle(): void;
        open: Exclude<import("./dialog.parts.js").DialogProps['open'], void | null>;
        onOpenChange: Exclude<import("./dialog.parts.js").DialogProps['onOpenChange'], void | null>;
        modal: Exclude<import("./dialog.parts.js").DialogProps['modal'], void | null>;
        dialogScope: import("./dialog.parts.js").DialogScopes;
        adaptScope: string;
        onAnimationComplete?: import("./dialog.parts.js").DialogProps['onAnimationComplete'];
    };
    onTransition?: import("../../../styling/types/types.js").OnTransition;
}, "branches" | "context" | "disableOutsidePointerEvents" | "trapFocus"> & {
    scope?: import("./dialog.parts.js").DialogScopes;
}, import("../../../styling/types/types.js").StackStyleBase, Omit<{
    bordered?: boolean | undefined;
    elevate?: boolean | undefined;
}, "children" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | keyof import("../../../styling/types/native-view.js").FrameFocusCaptureProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
declare function DialogRoot(props: React.ComponentProps<typeof UiDialog>): React.JSX.Element;
export declare const Dialog: import("../../../styling/withStaticProperties.js").Combined<typeof DialogRoot, {
    Trigger: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "scope"> & {
        scope?: import("./dialog.parts.js").DialogScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Portal: import("../../../runtime/refs/index.js").RefComponent<import("../../../styling/types/types.js").ThestralUIElement, import("./dialog.parts.js").DialogPortalProps>;
    Title: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, "scope"> & {
        scope?: import("./dialog.parts.js").DialogScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{
        size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
        unstyled?: boolean | undefined;
    }, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Description: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUITextElement, Omit<import("../../../styling/types/types.js").TextNonStyleProps, "scope"> & {
        scope?: import("./dialog.parts.js").DialogScopes;
    }, import("../../../styling/types/types.js").TextStylePropsBase, Omit<{
        size?: import("../../../styling/typography/get-font-sized.js").GetFontSizedInput | undefined;
    }, "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Close: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "displayWhenAdapted" | "scope"> & {
        displayWhenAdapted?: boolean;
    } & {
        scope?: import("./dialog.parts.js").DialogScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, "displayWhenAdapted" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    FocusScope: (props: import("../../../behaviors/focus/scope/FocusScopeController.js").FocusScopeControllerProps) => React.JSX.Element;
    Adapt: import("../../../styling/withStaticProperties.js").Combined<(props: import("../adapt/index.js").AdaptProps) => React.JSX.Element, {
        Contents: typeof import("../adapt/index.js").AdaptContents;
    }>;
    Overlay: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "forceMount" | "scope"> & {
        forceMount?: boolean;
    } & {
        scope?: import("./dialog.parts.js").DialogScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        open?: boolean | undefined;
    }, "forceMount" | "scope">, import("../../../styling/types/types.js").StaticConfigPublic>;
    Content: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, import("../../../styling/types/types.js").ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, "children" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | keyof import("../../../styling/types/native-view.js").FrameFocusCaptureProps> & Omit<Omit<import("../../../behaviors/layering/DismissableProps.js").DismissableProps, "onDismiss" | "onPointerDownCapture" | keyof import("../../../styling/types/native-view.js").FrameFocusCaptureProps> & import("../../../styling/types/native-view.js").FrameFocusCaptureProps & {
        trapFocus?: import("../../../behaviors/focus/scope/types.js").FocusScopeProps['trapped'];
        onOpenAutoFocus?: import("../../../behaviors/focus/scope/types.js").FocusScopeProps['onMountAutoFocus'];
        onCloseAutoFocus?: import("../../../behaviors/focus/scope/types.js").FocusScopeProps['onUnmountAutoFocus'];
        context: {
            native?: boolean;
            cancelable?: boolean;
            forceMount?: boolean;
            keepChildrenMounted?: boolean;
            disableRemoveScroll?: boolean;
            hasPresentParts: boolean;
            setPartPresence(id: string, present: boolean): void;
            triggerRef: React.RefObject<import("../../../styling/types/types.js").ThestralUIElement | null>;
            contentRef: React.RefObject<import("../../../styling/types/types.js").ThestralUIElement | null>;
            contentId: string;
            titleId: string;
            descriptionId: string;
            titlePresent: boolean;
            descriptionPresent: boolean;
            setTitlePresent(present: boolean): void;
            setDescriptionPresent(present: boolean): void;
            onOpenToggle(): void;
            open: Exclude<import("./dialog.parts.js").DialogProps['open'], void | null>;
            onOpenChange: Exclude<import("./dialog.parts.js").DialogProps['onOpenChange'], void | null>;
            modal: Exclude<import("./dialog.parts.js").DialogProps['modal'], void | null>;
            dialogScope: import("./dialog.parts.js").DialogScopes;
            adaptScope: string;
            onAnimationComplete?: import("./dialog.parts.js").DialogProps['onAnimationComplete'];
        };
        onTransition?: import("../../../styling/types/types.js").OnTransition;
    }, "branches" | "context" | "disableOutsidePointerEvents" | "trapFocus"> & {
        scope?: import("./dialog.parts.js").DialogScopes;
    }, import("../../../styling/types/types.js").StackStyleBase, Omit<{
        bordered?: boolean | undefined;
        elevate?: boolean | undefined;
    }, "children" | "forceUnmount" | "onCloseAutoFocus" | "onEscapeKeyDown" | "onFocusOutside" | "onInteractOutside" | "onOpenAutoFocus" | "onPointerDownOutside" | "onTransition" | "scope" | keyof import("../../../styling/types/native-view.js").FrameFocusCaptureProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export {};
//# sourceMappingURL=dialog.skin.d.ts.map