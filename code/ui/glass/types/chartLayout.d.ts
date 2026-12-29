export declare function observeChart(element: HTMLDivElement, setWidth: (width: number) => void, setFontSize: (size: number) => void): (() => void) | undefined;
export declare function hasChartFocus(element: unknown): boolean;
export declare function chartOffset(node: {
    getBoundingClientRect(): {
        left: number;
    };
}, clientX: number): number;
//# sourceMappingURL=chartLayout.d.ts.map