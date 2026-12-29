import type { PortalBinding } from './contracts/portal.js';
import type { ReactNode } from 'react';
export type PortalRelayProps = {
    portalName: string;
    destination?: boolean;
    passThrough?: boolean;
    fill?: boolean;
    children?: ReactNode;
};
export declare function hasPortalRelay(): boolean;
export declare function PortalRelay(_props: PortalRelayProps): null;
export declare const portalBinding: (PortalBinding & {
    enabled: boolean;
}) | undefined;
//# sourceMappingURL=PortalRelay.d.ts.map