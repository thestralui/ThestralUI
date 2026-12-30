import type { PortalBinding } from '@thestralui/contracts/overlay/portal';
import type { NativePortalState } from './types.js';
import type { ComponentType } from 'react';
export interface PortalAccessor {
    readonly isEnabled: boolean;
    readonly ready: boolean;
    readonly state: NativePortalState;
    set(newState: NativePortalState): void;
}
export declare function getPortal(): PortalAccessor;
export declare function installPortal(create: () => PortalBinding | undefined): void;
type LegacyPortal = {
    Portal: PortalBinding['Portal'];
    PortalHost: ComponentType<{
        name: string;
        style?: object;
    }>;
    PortalProvider?: PortalBinding['PortalProvider'];
    hostStyle?: object;
};
export declare function portalBinding(): PortalBinding | LegacyPortal | undefined;
export {};
//# sourceMappingURL=portalState.d.ts.map