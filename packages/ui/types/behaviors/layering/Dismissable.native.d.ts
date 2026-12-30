import React from 'react';
import type { DismissableBranchProps, DismissableProps } from './DismissableProps.js';
export declare function dispatchDiscreteCustomEvent<E extends CustomEvent>(_target: E['target'], _event: E): void;
export declare function debugDismissableLayers(): React.ComponentRef<'article'>[];
export declare function getDismissableLayerCount(): number;
export declare function useHasDismissableLayers(): boolean;
export declare function useIsInsideDismissable(_ref: React.RefObject<React.ComponentRef<'article'> | null>): boolean;
export declare function useDismissableLayersAbove(_ref: React.RefObject<React.ComponentRef<'article'> | null>): number;
export declare const Dismissable: import("../../runtime/refs/index.js").RefComponent<unknown, DismissableProps>;
export declare const DismissableBranch: import("../../runtime/refs/index.js").RefComponent<unknown, DismissableBranchProps>;
//# sourceMappingURL=Dismissable.native.d.ts.map