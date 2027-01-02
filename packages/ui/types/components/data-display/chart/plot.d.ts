import type { ChartProps } from './chart.model.js';
import { type Series } from './projection.model.js';
type PlotProps = ChartProps & {
    model: Series;
    height: number;
    index?: number;
    inspect: (index: number) => void;
    total: number;
    start: number;
};
export declare function Plot(props: PlotProps): import("react").JSX.Element | null;
export {};
//# sourceMappingURL=plot.d.ts.map