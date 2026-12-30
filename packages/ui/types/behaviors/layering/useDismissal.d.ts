import React from 'react';
import type { DismissableProps } from './DismissableProps.js';
type Escape = () => void;
type InputRef = React.Ref<unknown> | undefined;
export declare function useDismissal(props: DismissableProps, useEvent: (handler: Escape) => Escape, createEscape: () => Parameters<NonNullable<DismissableProps['onEscapeKeyDown']>>[0], subscribeBack: (handler: Escape) => void | (() => void)): Escape | undefined;
export declare function useLayerChild(useComposedRefs: (...refs: InputRef[]) => InputRef, children: React.ReactNode, forwardedRef: React.Ref<unknown> | undefined, escape?: () => void): React.ReactNode;
export {};
//# sourceMappingURL=useDismissal.d.ts.map