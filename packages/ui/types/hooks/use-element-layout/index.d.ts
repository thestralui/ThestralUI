import type { LayoutEvent, LayoutObserver } from '@thestralui/contracts/rendering/layout';
import { type ReactNode, type RefObject, type useLayoutEffect } from 'react';
export declare function createLayoutController(useIsomorphicLayoutEffect: typeof useLayoutEffect, observer: LayoutObserver): (props: {
    disable: boolean;
    children: ReactNode;
}) => ReactNode;
type ObserveLayout = (ref: RefObject<{
    host?: unknown;
}>, onLayout?: ((e: LayoutEvent) => void) | null) => void;
export declare function createUseElementLayout(useIsomorphicLayoutEffect: typeof useLayoutEffect, observer: LayoutObserver): ObserveLayout;
export {};
//# sourceMappingURL=index.d.ts.map