import type { LayoutEvent, LayoutObserver } from "./contracts/layout.js";
import { type ReactNode, type RefObject, type useLayoutEffect } from "react";
export declare function createLayoutController(useIsomorphicLayoutEffect: typeof useLayoutEffect, observer: LayoutObserver): (props: {
	disable: boolean;
	children: ReactNode;
}) => ReactNode;
type ObserveLayout = (ref: RefObject<{
	host?: unknown;
}>, onLayout?: ((e: LayoutEvent) => void) | null) => void;
export declare function createUseElementLayout(useIsomorphicLayoutEffect: typeof useLayoutEffect, observer: LayoutObserver): ObserveLayout;
export {};

//# sourceMappingURL=useElementLayout.d.ts.map