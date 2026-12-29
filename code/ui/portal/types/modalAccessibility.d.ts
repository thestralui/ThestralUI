import type { ReactNode, ReactPortal } from 'react';
type PortalHost = HTMLElement;
type Modal = {
    id: string;
    parent: string | null;
    zIndex: number;
};
export declare function registerModal(destination: PortalHost, modal: Modal): () => void;
export declare function initialDestination(doc: PortalHost['ownerDocument'] | undefined): PortalHost | null;
export declare function observeDestination(source: HTMLTemplateElement, nested: boolean, publish: (destination: PortalHost) => void): () => void;
export declare function bindPortalHost(host: HTMLSpanElement, owner: string | null, hidden: boolean | undefined, customInset: boolean): (() => void) | undefined;
export declare function renderPortalItem(render: (children: ReactNode, host: PortalHost) => ReactPortal, children: ReactNode, host: PortalHost | undefined, root: boolean): ReactPortal | null;
export {};
//# sourceMappingURL=modalAccessibility.d.ts.map