import type { ComponentType } from 'react';
import type { Hosts } from '@thestralui/contracts/rendering/host';
type GradientProps = {
    pointerEvents: 'none';
    configuration: {
        colors: readonly number[];
        positions?: readonly number[];
        start?: readonly number[];
        end?: readonly number[];
    };
};
export declare let createGradient: (Gradient: ComponentType<GradientProps>, supportsBrush: () => boolean, processColor: (color: string) => unknown) => Hosts['platformGradient'];
export declare function bindGradient(host: {
    createGradient: typeof createGradient;
}): void;
export {};
//# sourceMappingURL=gradient.d.ts.map