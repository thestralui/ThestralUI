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
//# sourceMappingURL=PortalRelay.d.ts.map