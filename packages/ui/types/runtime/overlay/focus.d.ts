import type { ComponentRef, RefObject } from 'react';
type Host = ComponentRef<'span'>;
type LastFocus = RefObject<Host | null>;
export declare let registerScope: (entry: {
    container: Host;
    trapped: boolean;
    ancestors: readonly LastFocus[];
}, last: LastFocus, noFocus: boolean, recover: boolean) => () => void;
export declare let rememberFocus: (container: Host, opener: Host | null) => () => void;
export declare let hasVisibleFocus: (container: Host, current: Host | null) => current is Host;
export declare let enterScope: (container: Host, previous: Host | null, last: LastFocus) => void;
export declare let observeTab: (container: Host, trapped: boolean, loop: boolean) => () => void;
export declare let scopeDocument: (container: Host | null, current: () => object | undefined) => object | undefined;
export declare let activeElement: (owner: object) => Host | null;
export declare let isActiveScope: (container: Host, trapping?: boolean) => boolean;
export declare function bindRuntimeOverlayFocus(host: {
    registerScope: typeof registerScope;
    rememberFocus: typeof rememberFocus;
    hasVisibleFocus: typeof hasVisibleFocus;
    enterScope: typeof enterScope;
    observeTab: typeof observeTab;
    scopeDocument: typeof scopeDocument;
    activeElement: typeof activeElement;
    isActiveScope: typeof isActiveScope;
}): void;
export {};
//# sourceMappingURL=focus.d.ts.map