import * as React from 'react';
import type { Placement, Strategy } from './contracts/positioning.js';
interface PositionCallbacks<Refs, Triggers, Props> {
    refs: Refs;
    triggerElements?: Triggers;
    update(): void;
    getReferenceProps?(props?: any): Props;
    onHoverReference?(event: unknown): void;
    onLeaveReference?(): void;
}
export declare function usePositionCallbacks<Refs, Triggers, Props>(context: PositionCallbacks<Refs, Triggers, Props>): {
    refs: Refs;
    triggerElements: Triggers | undefined;
    update(): void;
    getReferenceProps(p?: any): Props | undefined;
    onHoverReference(e?: any): void;
    onLeaveReference(): void;
};
export declare function transformOriginFor(placement: Placement, floating: {
    width: number;
    height: number;
}, arrow: {
    x?: number;
    y?: number;
    centerOffset: number;
} | undefined, arrowSize: number): {
    x: string;
    y: string;
};
export declare function physicalPlacementFor(placement: Placement, mirror: boolean): Placement;
interface Anchor<Host> {
    refs: {
        reference?: React.RefObject<unknown>;
        setReference(node: Host | null): void;
    };
    triggerElements?: {
        add(id: string, host: Host): void;
        delete(id: string): void;
    };
    update(): void;
}
type Layout = {
    nativeEvent: {
        layout: {
            width: number;
            height: number;
        };
    };
};
interface Panel<Host> {
    x: number;
    y: number;
    open: boolean;
    hasFloating: boolean;
    strategy: Strategy;
    isPositioned?: boolean;
    update(): void;
    refs: {
        floating: React.RefObject<Host | null>;
        setFloating(host: Host | null): void;
        reference?: React.RefObject<unknown>;
    };
    middlewareData?: {
        hide?: {
            referenceHidden?: boolean;
        };
    };
    elements?: {
        reference?: unknown;
    };
}
export declare function bindPositionHooks<Host>({ isWeb, isReference, commit, transition, useIsomorphicLayoutEffect, useEvent, scheduleLayout, }: {
    isWeb: boolean;
    isReference(node: unknown): node is Host;
    commit(callback: () => void): void;
    transition(callback: () => void): void;
    useIsomorphicLayoutEffect: typeof React.useLayoutEffect;
    useEvent(callback: (event: Layout) => void): (event: Layout) => void;
    scheduleLayout(callback: () => void): () => void;
}): {
    useAnchorReference: (context: Anchor<Host>, scope: string | undefined, ref: React.RefObject<unknown>, virtualRef: React.RefObject<Host> | undefined) => {
        registerTrigger: (node: unknown) => void;
        safeSetReference: (node: any) => void;
        followRemount: (node: unknown) => void;
        positionAnchor: (currentTarget: unknown, sync: boolean) => boolean;
    };
    useAnchoredPanel: <FloatingHost>(context: Panel<FloatingHost>, animatePos: boolean | 'even-when-repositioning' | undefined) => {
        safeSetFloating: (node: any) => void;
        frameProps: {
            x?: undefined;
            y?: undefined;
            ref: (node: any) => void;
            onLayout?: ((event: Layout) => void) | undefined;
            top: number;
            left: number;
            position: Strategy;
            opacity: number;
            pointerEvents?: "none" | undefined;
            'aria-hidden'?: boolean | undefined;
            inert?: boolean | undefined;
        } | {
            x?: undefined;
            y?: undefined;
            ref: (node: any) => void;
            onLayout?: ((event: Layout) => void) | undefined;
            top: number;
            start: number;
            direction: 'ltr';
            position: Strategy;
            opacity: number;
            pointerEvents?: "none" | undefined;
            'aria-hidden'?: boolean | undefined;
            inert?: boolean | undefined;
        } | {
            x: number;
            y: number;
            ref: (node: any) => void;
            onLayout?: ((event: Layout) => void) | undefined;
            top: number;
            left: number;
            position: Strategy;
            opacity: number;
            pointerEvents?: "none" | undefined;
            'aria-hidden'?: boolean | undefined;
            inert?: boolean | undefined;
        } | {
            x: number;
            y: number;
            ref: (node: any) => void;
            onLayout?: ((event: Layout) => void) | undefined;
            top: number;
            start: number;
            direction: 'ltr';
            position: Strategy;
            opacity: number;
            pointerEvents?: "none" | undefined;
            'aria-hidden'?: boolean | undefined;
            inert?: boolean | undefined;
        };
        disableAnimationProp: "even-when-repositioning" | boolean | undefined;
    };
};
export {};
//# sourceMappingURL=usePosition.d.ts.map