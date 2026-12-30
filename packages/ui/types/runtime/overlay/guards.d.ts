import type { ComponentRef } from 'react';
export declare let retainGuards: (current: () => object | undefined, marker?: ComponentRef<'template'>) => (() => void) | undefined;
export declare function bindRuntimeOverlayGuards(host: {
    retainGuards: typeof retainGuards;
}): void;
//# sourceMappingURL=guards.d.ts.map