import type { ComponentRef, ReactNode, ReactPortal } from 'react';
type Host = ComponentRef<'span'>;
export declare let createPortal: (children: ReactNode, host: Host) => ReactPortal;
export declare function bindRuntimeOverlayRenderer(host: {
    createPortal: typeof createPortal;
}): void;
export {};
//# sourceMappingURL=renderer.d.ts.map