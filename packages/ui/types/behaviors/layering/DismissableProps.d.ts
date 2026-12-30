import type React from 'react';
import type { activeLayers } from '../../runtime/overlay/layers.js';
import type { ThestralUIChangeEventDetails, ThestralUIEventDetails } from '../../styling/eventDetails.js';
type LayerHost = ReturnType<typeof activeLayers>[number];
export type PointerDownOutsideDetails = ThestralUIChangeEventDetails<'outside-press', PointerEvent, {
    interaction: 'pointer';
}>;
export type FocusOutsideDetails = ThestralUIChangeEventDetails<'focus-out', FocusEvent, {
    interaction: 'focus';
}>;
export type InteractOutsideDetails = PointerDownOutsideDetails | FocusOutsideDetails;
export type DismissableDismissDetails = ThestralUIEventDetails<'escape-key', React.KeyboardEvent> | ThestralUIEventDetails<'outside-press', PointerEvent, {
    interaction: 'pointer';
}> | ThestralUIEventDetails<'focus-out', FocusEvent, {
    interaction: 'focus';
}>;
export interface DismissableProps {
    /**
     * When `true`, hover/focus/click interactions will be disabled on elements outside
     * the `Dismissable`. Users will need to click twice on outside elements to
     * interact with them: once to close the `Dismissable`, and again to trigger the element.
     */
    disableOutsidePointerEvents?: boolean;
    /**
     * Optional Set of branch elements that should not trigger dismissal.
     * Pass the same Set to DismissableBranch components to scope them to this Dismissable.
     */
    branches?: Set<LayerHost>;
    /**
     * Event handler called when the escape key is down.
     * Can be canceled.
     */
    onEscapeKeyDown?: (details: ThestralUIChangeEventDetails<'escape-key', React.KeyboardEvent>) => void;
    /**
     * Event handler called when the a `pointerdown` event happens outside of the `Dismissable`.
     * Can be canceled.
     */
    onPointerDownOutside?: (details: PointerDownOutsideDetails) => void;
    /**
     * Event handler called when the focus moves outside of the `Dismissable`.
     * Can be canceled.
     */
    onFocusOutside?: (details: FocusOutsideDetails) => void;
    /**
     * Event handler called when an interaction happens outside the `Dismissable`.
     * Specifically, when a `pointerdown` event happens outside or focus moves outside of it.
     * Can be canceled.
     */
    onInteractOutside?: (details: InteractOutsideDetails) => void;
    /**
     * Handler called when the `Dismissable` should be dismissed
     */
    onDismiss?: (details: DismissableDismissDetails) => void;
    /**
     * When using animations on exit, may want to simualte force unmount early
     */
    forceUnmount?: boolean;
    onPointerDownCapture?: React.PointerEventHandler<LayerHost>;
    onBlurCapture?: React.FocusEventHandler<LayerHost>;
    onFocusCapture?: React.FocusEventHandler<LayerHost>;
    children?: React.ReactNode;
}
export interface DismissableBranchProps {
    children?: React.ReactNode;
    /**
     * Optional Set to register this branch with.
     * Pass the same Set to the Dismissable to scope this branch to that specific layer.
     */
    branches?: Set<LayerHost>;
}
export {};
//# sourceMappingURL=DismissableProps.d.ts.map