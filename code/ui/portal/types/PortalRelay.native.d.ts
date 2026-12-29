import type { PortalBinding } from './contracts/portal.js';
export declare const PortalRelay: ({ portalName, destination, passThrough, fill, children, }: {
    portalName: string;
    destination?: boolean;
    passThrough?: boolean;
    fill?: boolean;
    children?: import("react").ReactNode;
}) => import("react").JSX.Element;
export declare function hasPortalRelay(): boolean;
export declare const portalBinding: PortalBinding & {
    enabled: boolean;
};
//# sourceMappingURL=PortalRelay.native.d.ts.map