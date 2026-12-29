import React from 'react';
import * as Floating from '@thestralui/floating-ui/Floating';
import type { PopupTriggerMap } from '@thestralui/ui/runtime/overlay/PopupTriggerMap';
import type { FloatingInteractionContext } from './interactions/types.js';
export type UseFloatingFn = typeof Floating.useFloating;
type InferFloatingProps = UseFloatingFn extends (props: infer Props) => any ? Props : never;
export type UseFloatingProps = InferFloatingProps & {
    sameScrollView?: boolean;
};
export type UseFloatingReturn = Floating.UseFloatingReturn & {
    context?: FloatingInteractionContext;
    getFloatingProps?: (props: {
        ref: any;
        [key: string]: any;
    }) => any;
    getReferenceProps?: (props: {
        ref: any;
        [key: string]: any;
    }) => any;
    open?: boolean;
    onHoverReference?: (event: any) => void;
    onLeaveReference?: () => void;
    triggerElements?: PopupTriggerMap;
};
export type UseFloatingOverrideFn = (props?: UseFloatingProps) => UseFloatingReturn;
export declare const FloatingOverrideContext: React.Context<UseFloatingOverrideFn | null>;
export declare const useFloating: (props: UseFloatingProps) => UseFloatingReturn;
export {};
//# sourceMappingURL=useFloating.d.ts.map