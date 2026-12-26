import '@thestralui/polyfill-dev';
import type { OpenChangeReason, UseHoverProps } from '@thestralui/floating';
import type { FrameFocusCaptureProps, NativeValue, ThestralUIElement, ViewProps } from '@thestralui/core';
import { type DismissableProps } from '@thestralui/dismissable';
import type { FocusScopeProps } from '@thestralui/focus-scope';
import { type PopperArrowExtraProps, type PopperArrowProps, type PopperContentProps, type PopperProps } from '@thestralui/popper';
import { type ScrollViewProps } from '@thestralui/scroll-view';
import type { YStackProps } from '@thestralui/stacks';
import * as React from 'react';
type ScopedPopoverProps<P> = Omit<P, 'scope'> & {
    scope?: PopoverScopes;
};
export declare const hasOpenPopovers: () => boolean;
export declare const closeOpenPopovers: () => boolean;
export declare const closeLastOpenedPopover: () => boolean;
type PopoverVia = 'hover' | 'press';
export type PopoverProps = ScopedPopoverProps<PopperProps> & {
    /** Use the platform presentation, anchored on regular-width iOS and adaptive on iPhone. */
    native?: NativeValue;
    /** Identifier of an external initiating control, such as a native toolbar item. */
    anchorID?: string;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean, via?: PopoverVia) => void;
    /**
     * When true, children never un-mount, otherwise they mount on open.
     * When "lazy", they mount inside a startTransition after first render.
     *
     * @default false
     */
    keepChildrenMounted?: boolean | 'lazy';
    /**
     * Enable staying open while mouseover
     */
    hoverable?: boolean | UseHoverProps;
    /**
     * disable opening when the trigger receives keyboard focus.
     * defaults to true unless hoverable is enabled.
     */
    disableFocus?: boolean;
    /**
     * Disable the dismissable layer (escape key, outside click handling).
     * Useful for popovers that stay mounted but are visually hidden.
     */
    disableDismissable?: boolean;
    /**
     * z-index for the popover portal. Use this when popovers need to appear
     * above other portaled content like dialogs or fixed headers.
     *
     * By default, ThestralUI automatically stacks overlays - later-opened content
     * appears above earlier content, and nested content appears above its parent.
     * Only set this if you need to override the automatic stacking behavior.
     *
     * @see https://github.com/roopism/thestralUI
     */
    zIndex?: number;
};
export type PopoverScopes = string;
type PopoverContextValue = {
    native?: boolean;
    anchorID?: string;
    customAnchorRef?: React.RefObject<any>;
    popoverScope: string;
    adaptScope: string;
    id: string;
    triggerRef: React.RefObject<any>;
    contentId?: string;
    open: boolean;
    onOpenChange(open: boolean, via: 'hover' | 'press'): void;
    onOpenToggle(): void;
    hasCustomAnchor: boolean;
    onCustomAnchorAdd(): void;
    onCustomAnchorRemove(): void;
    breakpointActive?: boolean;
    keepChildrenMounted?: boolean | 'lazy';
    disableDismissable?: boolean;
    hoverable?: boolean | object;
    anchorTo?: Rect;
    branches: Set<HTMLElement>;
    closeReasonRef?: React.RefObject<OpenChangeReason | undefined>;
};
type PopoverTriggerStateSetter = React.Dispatch<React.SetStateAction<boolean>>;
type PopoverTriggerContextValue = {
    triggerRef: React.RefObject<any>;
    hasCustomAnchor: boolean;
    anchorTo?: Rect;
    branches: Set<HTMLElement>;
    onOpenToggle(): void;
    setActiveTrigger(id: string | null): void;
    registerTrigger(id: string, setOpen: PopoverTriggerStateSetter): void;
    unregisterTrigger(id: string): void;
};
export declare const PopoverContext: import("@thestralui/core").StyledContext<PopoverContextValue, never>;
export declare const PopoverZIndexContext: React.Context<number | undefined>;
export declare const PopoverTriggerContext: import("@thestralui/core").StyledContext<PopoverTriggerContextValue, never>;
export declare const usePopoverContext: (scope?: string) => PopoverContextValue;
export declare const usePopoverTriggerContext: (scope?: string) => PopoverTriggerContextValue;
/**
 * Read reactive popover open state from the popover context.
 */
export declare function usePopoverOpen(scope?: string): boolean;
/**
 * Hook to set up trigger registration/isolation logic.
 * Used internally by Popover and can be used by Tooltip.
 */
export declare function usePopoverTriggerSetup(open: boolean): {
    setActiveTrigger: (id: string | null) => void;
    registerTrigger: (id: string, setOpenState: PopoverTriggerStateSetter) => void;
    unregisterTrigger: (id: string) => void;
};
export type PopoverContextProviderProps = {
    native?: boolean;
    anchorID?: string;
    scope: string;
    children: React.ReactNode;
    open: boolean;
    onOpenChange(open: boolean, via?: 'hover' | 'press'): void;
    onOpenToggle(): void;
    triggerRef: React.RefObject<any>;
    id?: string;
    contentId?: string;
    hasCustomAnchor?: boolean;
    onCustomAnchorAdd?: () => void;
    onCustomAnchorRemove?: () => void;
    anchorTo?: Rect;
    adaptScope?: string;
    breakpointActive?: boolean;
    keepChildrenMounted?: boolean | 'lazy';
    disableDismissable?: boolean;
    hoverable?: boolean | object;
    closeReasonRef?: React.RefObject<OpenChangeReason | undefined>;
};
/**
 * Provider that sets up both PopoverContext and PopoverTriggerContext.
 * Use this in Tooltip or other components that need popover trigger behavior.
 */
export declare const PopoverContextProvider: React.MemoExoticComponent<({ scope, children, open, onOpenChange, onOpenToggle, triggerRef, id, contentId, native, anchorID, hasCustomAnchor, onCustomAnchorAdd, onCustomAnchorRemove, anchorTo, adaptScope, breakpointActive, keepChildrenMounted, disableDismissable, hoverable, closeReasonRef, }: PopoverContextProviderProps) => React.JSX.Element>;
export type PopoverAnchorProps = ScopedPopoverProps<YStackProps>;
declare const PopoverAnchorComponent: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, PopoverAnchorProps>;
export declare const PopoverAnchor: typeof PopoverAnchorComponent;
export type PopoverTriggerProps = ScopedPopoverProps<ViewProps & {
    /**
     * When true, disables the built-in click-to-toggle behavior on the trigger.
     * Useful for hoverable popovers where you want to control open/close
     * entirely through hover or your own handlers.
     */
    disablePressTrigger?: boolean;
}>;
declare const PopoverTriggerComponent: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, PopoverTriggerProps>;
export declare const PopoverTrigger: typeof PopoverTriggerComponent;
export interface PopoverContentTypeProps extends Omit<PopoverContentImplProps, 'disableOutsidePointerEvents'> {
    /**
     * Enable smooth animation when the content position changes (e.g., when flipping sides)
     */
    animatePosition?: boolean | 'even-when-repositioning';
}
export type PopoverContentProps = PopoverContentTypeProps;
export declare const PopoverContent: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof PopoverContentTypeProps> & PopoverContentTypeProps, import("@thestralui/core").StackStyleBase, Omit<{}, keyof PopoverContentTypeProps>, import("@thestralui/core").StaticConfigPublic>;
export type PopoverContentImplProps = Omit<PopperContentProps, keyof FrameFocusCaptureProps> & Omit<DismissableProps, 'onDismiss' | 'children' | 'onPointerDownCapture' | keyof FrameFocusCaptureProps> & FrameFocusCaptureProps & {
    /**
     * Rather than mount the content immediately, mounts it in a useEffect
     * inside a startTransition to clear the main thread
     */
    lazyMount?: boolean;
    /**
     * Used to force mounting when more control is needed. Useful when
     * controlling animation with React animation libraries. Matches Dialog:
     * disables part presence gating so the content is always mounted.
     */
    forceMount?: boolean;
    /**
     * Whether focus should be trapped within the `Popover`
     * @default false
     */
    trapFocus?: FocusScopeProps['trapped'];
    /**
     * Whether popover should not focus contents on open
     * @default false
     */
    disableFocusScope?: boolean;
    /**
     * Event handler called when auto-focusing on open. Can be canceled.
     */
    onOpenAutoFocus?: FocusScopeProps['onMountAutoFocus'];
    /**
     * Event handler called when auto-focusing on close. Can be canceled.
     */
    onCloseAutoFocus?: FocusScopeProps['onUnmountAutoFocus'] | false;
    enableRemoveScroll?: boolean;
    /**
     * Performance - if never going to use feature can permanently disable
     */
    alwaysDisable?: {
        focus?: boolean;
        'remove-scroll'?: boolean;
        dismiss?: boolean;
    };
};
export type PopoverCloseProps = ScopedPopoverProps<YStackProps>;
export declare const PopoverClose: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, PopoverCloseProps>;
export type PopoverArrowProps = PopperArrowProps;
export declare const PopoverArrow: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof PopperArrowExtraProps> & PopperArrowExtraProps, import("@thestralui/core").StackStyleBase, Omit<{}, keyof PopperArrowExtraProps>, import("@thestralui/core").StaticConfigPublic>;
type Rect = {
    x: number;
    y: number;
    width: number;
    height: number;
};
export type Popover = {
    anchorTo: (rect: Rect) => void;
    toggle: () => void;
    open: () => void;
    close: () => void;
    setOpen: (open: boolean) => void;
};
export type PopoverScrollViewProps = ScrollViewProps & {
    scope?: string;
};
export declare const Popover: import("@thestralui/helpers").Combined<import("@thestralui/compose-refs").RefComponent<Popover, PopoverProps>, {
    Anchor: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, PopoverAnchorProps>;
    Arrow: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof PopperArrowExtraProps> & PopperArrowExtraProps, import("@thestralui/core").StackStyleBase, Omit<{}, keyof PopperArrowExtraProps>, import("@thestralui/core").StaticConfigPublic>;
    Trigger: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, PopoverTriggerProps>;
    Content: import("@thestralui/core").ThestralUIComponent<import("@thestralui/core").TamaDefer, ThestralUIElement, Omit<import("@thestralui/core").RNThestralUIViewNonStyleProps, keyof PopoverContentTypeProps> & PopoverContentTypeProps, import("@thestralui/core").StackStyleBase, Omit<{}, keyof PopoverContentTypeProps>, import("@thestralui/core").StaticConfigPublic>;
    Close: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, PopoverCloseProps>;
    Adapt: import("@thestralui/helpers").Combined<(props: import("@thestralui/adapt").AdaptProps) => React.JSX.Element, {
        Contents: typeof import("@thestralui/adapt").AdaptContents;
    }>;
    ScrollView: import("@thestralui/compose-refs").RefComponent<import("@thestralui/scroll-view").ScrollViewRef, PopoverScrollViewProps>;
    FocusScope: (props: import("@thestralui/focus-scope/types/types").ScopedProps<import("@thestralui/focus-scope").FocusScopeControllerProps>) => React.JSX.Element;
}>;
export {};
//# sourceMappingURL=Popover.d.ts.map