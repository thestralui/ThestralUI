import { ThestralUIElement } from '@thestralui/core';
import { getDismissableLayerCount } from './dismissableHost.js';
import * as React from 'react';
import type { DismissableBranchProps, DismissableProps } from './DismissableProps.js';
export declare function dispatchDiscreteCustomEvent<E extends CustomEvent>(target: E['target'], event: E): void;
export { getDismissableLayerCount };
/**
 * debug helper - logs what elements are registered as dismissable layers
 */
export declare function debugDismissableLayers(): HTMLElement[];
/**
 * hook that returns true when any dismissable layer is active
 * re-renders when the state changes
 * includes every mounted frame, regardless of its React tree
 */
export declare function useHasDismissableLayers(): boolean;
export declare function useIsInsideDismissable(ref: React.RefObject<HTMLElement | null>): boolean;
export declare function useDismissableLayersAbove(ref: React.RefObject<HTMLElement | null>): number;
declare const Dismissable: import("@thestralui/compose-refs").RefComponent<HTMLElement, DismissableProps & {
    asChild?: boolean;
}>;
declare const DismissableBranch: import("@thestralui/compose-refs").RefComponent<ThestralUIElement, DismissableBranchProps>;
export { Dismissable, DismissableBranch };
export type { DismissableDismissDetails, DismissableProps, FocusOutsideDetails, InteractOutsideDetails, PointerDownOutsideDetails, } from './DismissableProps.js';
//# sourceMappingURL=Dismissable.d.ts.map