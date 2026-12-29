import type { AriaAttributes, ComponentRef, RefObject, SyntheticEvent } from 'react';
import type { FlipOptions, OverflowOptions, Positioning, Rect } from '@thestralui/contracts/overlay/positioning';
import type { ThestralUIElement } from '../../styling/types/types.js';
import type { ViewProps } from '../../styling/types/native-view.js';
import type { FloatingInteractionContext, Middleware, PopupTriggerMap, ReferenceType, UseFloatingOptions } from '../../runtime/overlay/positioning.js';
export { FloatingOverrideContext, offset, shift } from '../../runtime/overlay/positioning.js';
export type { OffsetOptions } from '@thestralui/contracts/overlay/positioning';
export type { Middleware, PopupTriggerMap, ReferenceType, UseFloatingOptions };
type Panel = ComponentRef<'span'>;
type Anchor = NonNullable<ReturnType<Panel['querySelector']>>;
export type Coords = Pick<Rect, 'x' | 'y'>;
export type Alignment = 'start' | 'end';
export type MiddlewareState = Parameters<Middleware['fn']>[0];
export type ArrowOptions = {
    element: Panel | null;
};
export type SizeOptions = OverflowOptions & {
    boundary?: Anchor | Anchor[] | 'clippingAncestors';
    apply?(state: MiddlewareState & {
        availableHeight: number;
        availableWidth: number;
    }): void;
};
export declare let arrow: (options: ArrowOptions) => Middleware;
export declare let hide: (options?: OverflowOptions) => Middleware;
export declare let size: (options?: SizeOptions) => Middleware;
export declare let flip: (options?: FlipOptions) => Middleware;
export declare let getOverflowAncestors: (element: Anchor) => SyntheticEvent['target'][];
export declare let platform: {
    isRTL?(host: Anchor): boolean;
};
export type UseFloatingProps = UseFloatingOptions & {
    sameScrollView?: boolean;
    platform?: typeof platform;
};
type Position = ReturnType<Positioning<ThestralUIElement>['useFloating']>;
type AnchorProps = Pick<ViewProps, 'onFocus' | 'onBlur' | 'onPointerEnter' | 'onMouseEnter' | 'onMouseLeave'> & {
    ref?: unknown;
};
export type UseFloatingReturn = Omit<Position, 'refs'> & {
    context?: FloatingInteractionContext;
    refs: {
        setReference(host: ThestralUIElement | ReferenceType | null): void;
        setFloating(host: ThestralUIElement | null): void;
        reference: RefObject<ThestralUIElement | ReferenceType | null>;
        floating: RefObject<ThestralUIElement | null>;
    };
    elements: {
        reference: ThestralUIElement | ReferenceType | null;
        floating: ThestralUIElement | null;
    };
    middlewareData: {
        arrow?: Partial<Coords> & {
            centerOffset: number;
        };
        checkFloating?: {
            hasFloating: boolean;
        };
        transformOrigin?: {
            x: string;
            y: string;
        };
        hide?: {
            referenceHidden?: boolean;
        };
        viewportBounds?: {
            maxWidth?: number;
            maxHeight?: number;
        };
        measurement?: {
            opening: symbol;
            reference: unknown;
            floating: unknown;
        };
    };
    getReferenceProps?(props: {
        ref: unknown;
    }): AnchorProps | undefined;
    getFloatingProps?(props: {
        ref: unknown;
    }): Pick<ViewProps, 'role' | 'aria-label' | 'aria-labelledby' | 'aria-modal'> & Pick<AriaAttributes, 'aria-describedby'> & {
        style?: object;
    };
    triggerElements?: PopupTriggerMap;
    onHoverReference?(event: unknown): void;
    onLeaveReference?(): void;
};
export declare let useFloating: (props: UseFloatingProps) => UseFloatingReturn;
export declare function bindBehaviorsPositioningFloating(host: {
    arrow: typeof arrow;
    hide: typeof hide;
    size: typeof size;
    flip: typeof flip;
    getOverflowAncestors: typeof getOverflowAncestors;
    platform: typeof platform;
    useFloating: typeof useFloating;
}): void;
//# sourceMappingURL=floating.d.ts.map