export type ChartMark = 'bar' | 'line' | 'area' | 'point';
export type ChartDatum = {
    label: string;
    value: number;
    /** Localized description including units, for example “18 visits”. */
    valueLabel?: string;
};
export type ChartProps = {
    label: string;
    summary?: string;
    xAxisLabel: string;
    yAxisLabel: string;
    mark: ChartMark;
    data: readonly ChartDatum[];
    yAxisPosition?: 'leading' | 'trailing';
    domain?: readonly [number, number];
    color?: string;
    height?: number;
    direction?: 'ltr' | 'rtl';
    locale?: string;
    testID?: string;
};
export declare function chartModel({ data, domain, locale }: ChartProps): {
    low: number;
    high: number;
    ticks: {
        value: number;
        label: string;
    }[];
    points: {
        label: string;
        value: number;
        valueLabel: string;
    }[];
};
export declare function chartHeight(height?: number): number;
//# sourceMappingURL=chart.model.d.ts.map