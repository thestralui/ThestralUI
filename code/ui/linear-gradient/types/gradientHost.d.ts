import type { ComponentType } from 'react';
import type { Hosts } from './contracts/host.js';
type GradientProps = {
    pointerEvents: 'none';
    configuration: {
        colors: readonly number[];
        positions?: readonly number[];
        start?: readonly number[];
        end?: readonly number[];
    };
};
export declare function createGradient(Gradient: ComponentType<GradientProps>, supportsBrush: () => boolean, processColor: (color: string) => unknown): (...[props, colors, locations, start, end]: Parameters<Hosts['platformGradient']>) => import("react").JSX.Element | null;
export {};
//# sourceMappingURL=gradientHost.d.ts.map