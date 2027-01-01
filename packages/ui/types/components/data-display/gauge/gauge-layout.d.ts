import type { ComponentType } from 'react';
import { type GaugeProps as Meter, type GaugeGroupProps as Group } from './gauge.model.js';
import type { GaugeGroupProps, GaugeProps } from './adaptive-gauge.types.js';
type Hosts = {
    meter: ComponentType<Meter>;
    group?: ComponentType<Group>;
};
export declare function SingleReading({ meter: Meter, ...props }: GaugeProps & Hosts): import("react").JSX.Element;
export declare function Readings({ meter: Meter, group: Group, readings, testID, spacing, minHeight, tint, ...props }: GaugeGroupProps & Hosts): import("react").JSX.Element;
export {};
//# sourceMappingURL=gauge-layout.d.ts.map