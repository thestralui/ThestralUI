import type { SelectedPortalBinding } from '@thestralui/contracts/overlay/portal';
import type { ReactNode } from 'react';
export type PortalRelayProps = {
    portalName: string;
    destination?: boolean;
    passThrough?: boolean;
    fill?: boolean;
    children?: ReactNode;
};
export declare function PortalRelay(_props: PortalRelayProps): null;
export declare const portalBinding: SelectedPortalBinding | undefined;
//# sourceMappingURL=PortalRelay.d.ts.map