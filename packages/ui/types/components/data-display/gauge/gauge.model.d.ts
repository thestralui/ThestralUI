export declare const gaugeTrack: {
    readonly linear: 4;
    readonly capacity: 8;
};
export type GaugeProps = {
    label: string;
    value: number;
    valueLabel?: string;
    min?: number;
    max?: number;
    variant?: 'linear' | 'capacity' | 'circular';
    tint?: string;
    testID?: string;
    direction?: 'ltr' | 'rtl';
};
export type GaugeGroupProps = Pick<GaugeProps, 'direction' | 'tint' | 'testID'> & {
    readings: readonly Omit<GaugeProps, 'direction' | 'tint'>[];
    spacing: number;
    minHeight?: number;
};
export declare function gaugeReading({ value, min, max, valueLabel }: GaugeProps): {
    min: number;
    max: number;
    value: number;
    step: number | undefined;
    fraction: number;
    text: string;
} | {
    min: number;
    max: number;
    value: number;
    fraction: number;
    text: string;
};
//# sourceMappingURL=gauge.model.d.ts.map