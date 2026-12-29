import type { SelectedPortalBinding } from '@thestralui/contracts/overlay/portal';
import type { ComponentType, ReactNode } from 'react';
export declare let portalBinding: SelectedPortalBinding | undefined;
export type PortalRelayProps = {
    portalName: string;
    destination?: boolean;
    passThrough?: boolean;
    fill?: boolean;
    children?: ReactNode;
};
export declare let PortalRelay: ComponentType<PortalRelayProps>;
export declare function bindRuntimeOverlayProvider(host: {
    portalBinding: typeof portalBinding;
    PortalRelay: typeof PortalRelay;
}): void;
//# sourceMappingURL=provider.d.ts.map