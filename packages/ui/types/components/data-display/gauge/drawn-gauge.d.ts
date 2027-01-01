import type * as Adaptive from './adaptive-gauge.types.js';
export type GaugeProps = Omit<Adaptive.GaugeProps, 'native'>;
export type GaugeGroupProps = Omit<Adaptive.GaugeGroupProps, 'native'>;
export type { Reading } from './adaptive-gauge.types.js';
export declare function Gauge(props: GaugeProps): import("react").JSX.Element;
export declare function GaugeGroup(props: GaugeGroupProps): import("react").JSX.Element;
//# sourceMappingURL=drawn-gauge.d.ts.map