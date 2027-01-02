import { chartModel, type ChartProps } from './chart.model.js';
export declare function Chart(props: ChartProps): import("react").JSX.Element;
type PlotProps = ChartProps & {
    model: ReturnType<typeof chartModel>;
};
export declare function SystemPlot(props: PlotProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=chart.parts.native.d.ts.map