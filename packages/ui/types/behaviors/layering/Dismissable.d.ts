import { type ThestralUIElement } from '../../styling/types/types.js';
import { activeLayers, getDismissableLayerCount } from '../../runtime/overlay/layers.js';
import * as React from 'react';
import type { DismissableBranchProps, DismissableProps } from './DismissableProps.js';
export declare function dispatchDiscreteCustomEvent<E extends CustomEvent>(target: E['target'], event: E): void;
type LayerHost = ReturnType<typeof activeLayers>[number];
export { getDismissableLayerCount };
/**
 * debug helper - logs what elements are registered as dismissable layers
 */
export declare function debugDismissableLayers(): LayerHost[];
/**
 * hook that returns true when any dismissable layer is active
 * re-renders when the state changes
 * includes every mounted frame, regardless of its React tree
 */
export declare function useHasDismissableLayers(): boolean;
export declare function useIsInsideDismissable(ref: React.RefObject<LayerHost | null>): boolean;
export declare function useDismissableLayersAbove(ref: React.RefObject<LayerHost | null>): number;
declare const Dismissable: import("../../runtime/refs/index.js").RefComponent<HTMLSpanElement, DismissableProps & {
    asChild?: boolean;
}>;
declare const DismissableBranch: import("../../runtime/refs/index.js").RefComponent<ThestralUIElement, DismissableBranchProps>;
export { Dismissable, DismissableBranch };
export type { DismissableDismissDetails, DismissableProps, FocusOutsideDetails, InteractOutsideDetails, PointerDownOutsideDetails, } from './DismissableProps.js';
//# sourceMappingURL=Dismissable.d.ts.map