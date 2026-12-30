import type { ComponentRef, RefObject } from 'react';
type Boundary = RefObject<ComponentRef<'template'> | null>;
export declare let useDisableBodyScroll: (enabled: boolean) => {
    start: Boundary;
    end: Boundary;
};
export declare function bindRuntimeOverlayScrollLock(host: {
    useDisableBodyScroll: typeof useDisableBodyScroll;
}): void;
export {};
//# sourceMappingURL=scroll-lock.d.ts.map