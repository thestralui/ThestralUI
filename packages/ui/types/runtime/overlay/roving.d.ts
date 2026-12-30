import type { ComponentRef, RefObject } from 'react';
type Host = ComponentRef<'span'>;
export declare let activeElement: (node: Host) => unknown;
export declare let focusFirst: (candidates: ({
    ref: RefObject<Host | null>;
} | undefined)[], options?: {
    preventScroll?: boolean;
}) => void;
export declare let tabDirection: (host: Host) => string | undefined;
export declare let isConnected: (host: Host) => boolean;
export declare let shouldRestore: (host: Host) => boolean;
export declare let containsTarget: (host: Host, target: unknown) => boolean;
export declare let focusButton: (host: Host) => void;
export declare let editsText: (target: unknown) => boolean;
export declare function bindRuntimeOverlayRoving(host: {
    activeElement: typeof activeElement;
    focusFirst: typeof focusFirst;
    tabDirection: typeof tabDirection;
    isConnected: typeof isConnected;
    shouldRestore: typeof shouldRestore;
    containsTarget: typeof containsTarget;
    focusButton: typeof focusButton;
    editsText: typeof editsText;
}): void;
export {};
//# sourceMappingURL=roving.d.ts.map