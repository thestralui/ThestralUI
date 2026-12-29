import type { ThestralUIElement } from '../../styling/types/types.js';
import { type ViewProps } from '../../styling/types/native-view.js';
import { createStyledContext } from '../../styling/createStyledContext.js';
import type { Placement, Strategy } from '@thestralui/contracts/overlay/positioning';
import type { PopupTriggerMap } from './floating.js';
import type { Coords, OffsetOptions, SizeOptions, UseFloatingReturn } from './floating.js';
import { flip, shift } from './floating.js';
import * as React from 'react';
type ShiftProps = typeof shift extends (options: infer Opts) => void ? Opts : never;
type FlipProps = typeof flip extends (options: infer Opts) => void ? Opts : never;
export type PopperContextShared = {
    open: boolean;
    hasFloating: boolean;
    arrowStyle?: Partial<Coords> & {
        centerOffset: number;
    };
    placement?: Placement;
    arrowRef: React.Ref<ThestralUIElement>;
    onArrowSize?: (val: number) => void;
    transformOrigin?: {
        x: string;
        y: string;
    };
};
export type PopperContextValue = UseFloatingReturn & PopperContextShared;
export declare const PopperContextFast: import("../../styling/types/types.js").StyledContext<PopperContextValue, never>;
export declare const PopperPositionContext: typeof createStyledContext & Pick<typeof PopperContextFast, 'context' | 'Provider' | 'Consumer' | 'useStyledContext'>;
export declare const usePopperContext: (scope?: string) => PopperContextValue, PopperProviderFast: React.Provider<PopperContextValue> & React.ProviderExoticComponent<Partial<PopperContextValue> & {
    children?: React.ReactNode;
    scope?: string;
}>;
export type PopperContextSlowValue = Pick<UseFloatingReturn, 'getReferenceProps' | 'update' | 'refs'> & {
    onHoverReference?: (event: any) => void;
    onLeaveReference?: () => void;
    triggerElements?: PopupTriggerMap;
};
export declare const PopperContextSlow: import("../../styling/types/types.js").StyledContext<PopperContextSlowValue, never>;
export declare const usePopperContextSlow: (scope?: string) => PopperContextSlowValue, PopperProviderSlow: React.Provider<PopperContextSlowValue> & React.ProviderExoticComponent<Partial<PopperContextSlowValue> & {
    children?: React.ReactNode;
    scope?: string;
}>;
export declare const PopperProvider: ({ scope, children, ...context }: PopperContextValue & {
    scope?: string;
    children?: React.ReactNode;
}) => React.JSX.Element;
export type PopperProps = {
    /**
     * Popper is a component used by other components to create interfaces, so scope is required
     * For example Popover uses it internally and sets a default "POPOVER_SCOPE".
     */
    scope?: string;
    /**
     * Optional, will disable measuring updates when open is false for better performance
     * */
    open?: boolean;
    children?: React.ReactNode;
    /**
     * Determine the preferred placement of the content in relation to the trigger
     */
    placement?: Placement;
    /**
     * Shifts content along either axis to stay within the viewport.
     * Pass an object to override shift options (mainAxis, crossAxis, padding, etc).
     * Defaults: { mainAxis: true, crossAxis: true, padding: 10 }
     * @see https://floating-ui.com/docs/shift
     */
    stayInFrame?: ShiftProps | boolean;
    /**
     * Allows content to switch sides when space is limited.
     * @see https://floating-ui.com/docs/flip
     */
    allowFlip?: FlipProps | boolean;
    /**
     * Resizes the content to fix inside the screen when space is limited
     * @see https://floating-ui.com/docs/size
     */
    resize?: boolean | Omit<SizeOptions, 'apply'>;
    /**
     * Choose between absolute or fixed positioning
     */
    strategy?: Strategy;
    /**
     * Move the content away from the trigger
     * @see https://floating-ui.com/docs/offset
     */
    offset?: OffsetOptions;
    disableRTL?: boolean;
    passThrough?: boolean;
};
export type PopperSetupOptions = {
    disableRTL?: boolean;
};
export declare function setupPopper(options?: PopperSetupOptions): void;
export declare function Popper(props: PopperProps): React.JSX.Element;
export type PopperAnchorExtraProps = {
    virtualRef?: React.RefObject<any>;
    scope?: string;
};
export type PopperAnchorProps = ViewProps;
export declare const PopperAnchor: import("../../styling/types/types.js").ThestralUIComponent<import("../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof PopperAnchorExtraProps> & PopperAnchorExtraProps, import("../../styling/types/types.js").StackStyleBase, Omit<{}, keyof PopperAnchorExtraProps>, {}>;
export type PopperContentProps = ViewProps & {
    scope?: string;
    /**
     * Enable smooth animation when the content position changes (e.g., when flipping sides)
     */
    animatePosition?: boolean | 'even-when-repositioning';
    passThrough?: boolean;
};
export declare const PopperContentFrame: import("../../styling/types/types.js").ThestralUIComponent<import("../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../styling/types/types.js").StackStyleBase, {}, import("../../styling/types/types.js").StaticConfigPublic>;
export declare const PopperContent: import("../../runtime/refs/index.js").RefComponent<ThestralUIElement, PopperContentProps>;
export type PopperArrowExtraProps = {
    offset?: number;
    /** arrow size in px */
    size?: number;
    scope?: string;
    /**
     * Enable smooth animation when the arrow position changes
     */
    animatePosition?: boolean;
};
export type PopperArrowProps = ViewProps & PopperArrowExtraProps;
export declare const PopperArrowFrame: import("../../styling/types/types.js").ThestralUIComponent<import("../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../styling/types/types.js").StackStyleBase, {}, import("../../styling/types/types.js").StaticConfigPublic>;
export declare const PopperArrow: import("../../runtime/refs/index.js").RefComponent<ThestralUIElement, PopperArrowProps>;
export {};
//# sourceMappingURL=Popper.d.ts.map