export declare let observeChart: (element: unknown, setWidth: (width: number) => void, setFontSize: (size: number) => void) => (() => void) | undefined;
export declare let hasChartFocus: (element: unknown) => boolean;
export declare let chartOffset: (node: {
    getBoundingClientRect(): {
        left: number;
    };
}, clientX: number) => number;
export declare function bindChartLayout(host: {
    observeChart: typeof observeChart;
    hasChartFocus: typeof hasChartFocus;
    chartOffset: typeof chartOffset;
}): void;
//# sourceMappingURL=chart-layout.d.ts.map