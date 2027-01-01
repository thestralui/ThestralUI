import { type ComponentType } from 'react';
import { type ChartProps as HostProps } from './chart.model.js';
import type { ChartProps as AdaptiveProps } from './adaptive-chart.types.js';
export type ChartProps = Omit<AdaptiveProps, 'native'>;
export type { ChartDatum, ChartMark } from './chart.model.js';
export declare function Chart(props: ChartProps): import("react").JSX.Element;
export declare function ChartFrame({ system, host: Host, ...props }: ChartProps & {
    system: boolean;
    host?: ComponentType<HostProps>;
}): import("react").JSX.Element;
//# sourceMappingURL=drawn-chart.d.ts.map