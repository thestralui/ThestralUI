import type { ComponentRef, ComponentType, Context, HTMLProps, MouseEvent, ReactNode, RefObject, SyntheticEvent } from 'react';
import type { PositionOptions, OffsetOptions, ShiftOptions, Rect, Side, Positioning } from '@thestralui/contracts/overlay/positioning';
type Host = ComponentRef<'span'>;
type Anchor = NonNullable<ReturnType<Host['querySelector']>>;
type NativeEvent = SyntheticEvent['nativeEvent'];
export type OpenChangeReason = 'hover' | 'focus' | 'click' | 'dismiss' | 'list-navigation' | 'escape-key' | 'reference-press' | 'safe-polygon';
export type Delay = number | {
    open?: number;
    close?: number;
};
export interface UseHoverProps {
    enabled?: boolean;
    delay?: Delay;
    restMs?: number;
    move?: boolean;
    handleClose?: ReturnType<typeof safePolygon> | null;
    mouseOnly?: boolean;
}
export interface PopupTriggerMap {
    add(id: string, element: Anchor): void;
    delete(id: string): void;
    hasElement(element: Anchor): boolean;
}
export declare let createFloatingEvents: () => {
    emit(event: string, data?: unknown): void;
    on(event: string, listen: (data?: unknown) => void): void;
    off(event: string, listen: (data?: unknown) => void): void;
};
type Targets = {
    reference: Anchor;
    floating: Host;
    domReference: Anchor;
};
export interface FloatingInteractionContext {
    open: boolean;
    onOpenChange(open: boolean, event?: NativeEvent, reason?: OpenChangeReason): void;
    refs: {
        [K in keyof Targets]: RefObject<Targets[K] | null>;
    };
    elements: {
        [K in keyof Targets]: Targets[K] | null;
    };
    dataRef: RefObject<{
        openEvent?: NativeEvent;
        placement?: string;
        typing?: boolean;
    }>;
    events?: ReturnType<typeof createFloatingEvents>;
    triggerElements?: PopupTriggerMap;
    handleCloseActiveRef?: RefObject<boolean>;
}
export type ReferenceType = Anchor | {
    getBoundingClientRect(): Rect;
    contextElement?: Anchor;
};
export type UseFloatingOptions = PositionOptions & {
    open?: boolean;
    middleware?: Middleware[];
    elements?: {
        reference?: ReferenceType | null;
        floating?: Host | null;
    };
    whileElementsMounted?(reference: ReferenceType, floating: Host, update: () => void): () => void;
};
export declare let useFloatingRaw: (props?: UseFloatingOptions) => ReturnType<Positioning<ReferenceType>['useFloating']> & {
    refs: {
        reference: RefObject<ReferenceType | null>;
        floating: RefObject<Host | null>;
    };
};
export declare let FloatingOverrideContext: Context<typeof useFloatingRaw | null>;
export declare let safePolygon: (options?: {
    requireIntent?: boolean;
    buffer?: number;
    blockPointerEvents?: boolean;
    __debug?: boolean;
}) => (context: {
    x: number;
    y: number;
    placement: string;
    elements: Targets;
    onClose(): void;
    tree?: unknown;
    leave?: boolean;
}) => (event: MouseEvent['nativeEvent']) => void;
type InteractionProps = {
    reference?: HTMLProps<Anchor>;
    floating?: HTMLProps<Host>;
};
export declare let useHover: (context: FloatingInteractionContext, props?: UseHoverProps) => InteractionProps;
export declare let useFocus: (context: FloatingInteractionContext, props?: {
    enabled?: boolean;
    visibleOnly?: boolean;
}) => InteractionProps;
export declare let useRole: (context: FloatingInteractionContext, props?: {
    role?: 'tooltip' | 'dialog';
}) => InteractionProps;
export declare let useInteractions: (interactions: Array<InteractionProps | void>) => {
    getReferenceProps(props?: HTMLProps<Anchor>): HTMLProps<Anchor>;
    getFloatingProps(props?: HTMLProps<Host>): HTMLProps<Host>;
};
type DelayGroup = {
    currentId: string | null | undefined;
    setCurrentId(id: string | null | undefined): void;
    isGrouped?: boolean;
    delay: Delay;
};
export declare let useDelayGroupContext: () => DelayGroup;
export declare let useDelayGroup: (context: FloatingInteractionContext, options?: {
    id?: string;
}) => Pick<DelayGroup, 'currentId' | 'delay'>;
export declare let FloatingDelayGroup: ComponentType<{
    children: ReactNode;
    delay: Delay;
    timeoutMs?: number;
}>;
export type SideObject = Record<Side, number>;
type MiddlewareResult = {
    x?: number;
    y?: number;
    reset?: boolean | {
        rects: boolean;
    };
};
export type Middleware = {
    name: string;
    options?: unknown;
    fn(state: {
        rects: {
            reference: Rect;
            floating: Rect;
        };
        elements: {
            reference: ReferenceType;
            floating: Host;
        };
        platform: {
            getDimensions(element: Host): Promise<Pick<Rect, 'width' | 'height'>>;
        };
    }): MiddlewareResult | Promise<MiddlewareResult>;
};
export declare let inner: (props: {
    listRef: RefObject<Array<Host | null>>;
    index: number | null;
    overflowRef: RefObject<SideObject | null>;
    onFallbackChange?(fallback: boolean): void;
    padding?: number;
    minItemsVisible?: number;
    referenceOverflowThreshold?: number;
}) => Middleware;
export declare let offset: (options?: OffsetOptions) => Middleware;
export declare let shift: (options?: ShiftOptions) => Middleware;
export declare let getOverflowAncestors: (element: Host) => SyntheticEvent['target'][];
export declare let useTypeahead: (context: Pick<FloatingInteractionContext, 'open' | 'dataRef'>, props: {
    listRef: RefObject<Array<string | null>>;
    activeIndex: number | null;
    selectedIndex?: number | null;
    onMatch?(index: number): void;
}) => InteractionProps;
export declare let PopupTriggerMap: new () => PopupTriggerMap;
export declare function bindRuntimeOverlayPositioning(host: {
    createFloatingEvents: typeof createFloatingEvents;
    useFloatingRaw: typeof useFloatingRaw;
    FloatingOverrideContext: typeof FloatingOverrideContext;
    safePolygon: typeof safePolygon;
    useHover: typeof useHover;
    useFocus: typeof useFocus;
    useRole: typeof useRole;
    useInteractions: typeof useInteractions;
    useDelayGroupContext: typeof useDelayGroupContext;
    useDelayGroup: typeof useDelayGroup;
    FloatingDelayGroup: typeof FloatingDelayGroup;
    inner: typeof inner;
    offset: typeof offset;
    shift: typeof shift;
    getOverflowAncestors: typeof getOverflowAncestors;
    useTypeahead: typeof useTypeahead;
    PopupTriggerMap: typeof PopupTriggerMap;
}): void;
export {};
//# sourceMappingURL=positioning.d.ts.map