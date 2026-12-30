import { type ComponentType, type ReactNode } from 'react';
type PortalRelayProps = {
    portalName: string;
    destination?: boolean;
    passThrough?: boolean;
    fill?: boolean;
    children?: ReactNode;
};
type Layout = {
    width: number;
    height: number;
};
export declare function createPortalRelay(Host: ComponentType<{
    children?: ReactNode;
    portalName: string;
    destination: boolean;
    passThrough: boolean;
    pointerEvents: 'box-none';
    collapsable: boolean;
    onLayout?: (event: {
        nativeEvent: {
            layout: Layout;
        };
    }) => void;
    style?: object;
}>): ({ portalName, destination, passThrough, fill, children, }: PortalRelayProps) => import("react").JSX.Element;
export {};
//# sourceMappingURL=relay.d.ts.map