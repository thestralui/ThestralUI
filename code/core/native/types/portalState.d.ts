import type { PortalBinding } from "./contracts/portal.js";
import type { NativePortalState } from "./types.js";
export interface PortalAccessor {
	readonly isEnabled: boolean;
	readonly state: NativePortalState;
	set(newState: NativePortalState): void;
}
export declare function getPortal(): PortalAccessor;
export declare function installPortal(create: () => PortalBinding | undefined): void;
export declare function portalBinding(): PortalBinding | undefined;

//# sourceMappingURL=portalState.d.ts.map