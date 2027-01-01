import type { Look } from '../../control.types.js';
import type { ChartProps as Series } from './chart.model.js';
export type ChartProps = Series & Look & {
    loading?: boolean;
    error?: string;
    emptyText?: string;
};
export type { ChartDatum, ChartMark } from './chart.model.js';
//# sourceMappingURL=adaptive-chart.types.d.ts.map