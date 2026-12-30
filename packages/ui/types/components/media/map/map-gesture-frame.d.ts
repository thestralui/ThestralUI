import { type ReactNode } from 'react';
type Props = {
    label: string;
    pan: (dx: number, dy: number) => void;
    zoom: (step: number) => void;
};
export declare function MapGestureFrame({ label, pan, zoom }: Props): import("react").JSX.Element;
export declare function MapCredit({ children, href }: {
    children: ReactNode;
    href: string;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=map-gesture-frame.d.ts.map