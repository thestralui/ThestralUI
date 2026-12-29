import type { ComponentType, ReactNode } from 'react';
export type NativePortalProps = {
    hostName?: string;
    children: ReactNode;
};
export type NativePortalHostProps = {
    name: string;
    /** Fill the enclosing window for overlays. Inline slots keep their own layout. */
    fill?: boolean;
};
export type NativePortalProviderProps = {
    children: ReactNode;
};
export interface PortalBinding<Host = unknown> {
    Portal: ComponentType<NativePortalProps>;
    PortalHost: ComponentType<NativePortalHostProps>;
    PortalProvider: ComponentType<NativePortalProviderProps>;
    preservesContext: boolean;
    /** Return a cleanup that puts the node back at its original location. */
    relocate?(node: Host, destination: Host): () => void;
}
/** Live selection. Enabling a provider can precede host installation. */
export interface SelectedPortalBinding extends PortalBinding {
    readonly enabled: boolean;
    readonly ready: boolean;
    readonly hasRelay: boolean;
}
//# sourceMappingURL=portal.d.ts.map