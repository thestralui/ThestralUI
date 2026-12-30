import type { ComponentRef, ReactNode, ReactPortal } from 'react';
type Host = ComponentRef<'span'>;
export declare let initialDestination: (owner: object | undefined) => Host | null;
export declare let observeDestination: (marker: ComponentRef<'template'>, nested: boolean, publish: (host: Host) => void) => () => void;
export declare let bindPortalHost: (host: Host, owner: string | null, hidden: boolean | undefined, customInset: boolean) => (() => void) | undefined;
export declare let registerModal: (destination: Host, modal: {
    id: string;
    parent: string | null;
    zIndex: number;
}) => () => void;
export declare let renderPortalItem: (render: (children: ReactNode, host: Host) => ReactPortal, children: ReactNode, host: Host | undefined, root: boolean) => ReactPortal | null;
export declare function bindRuntimeOverlayPortal(host: {
    initialDestination: typeof initialDestination;
    observeDestination: typeof observeDestination;
    bindPortalHost: typeof bindPortalHost;
    registerModal: typeof registerModal;
    renderPortalItem: typeof renderPortalItem;
}): void;
export {};
//# sourceMappingURL=portal.d.ts.map