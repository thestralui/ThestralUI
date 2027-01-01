export type WheelOption = {
    value: string;
    label: string;
    disabled?: boolean;
    testID?: string;
};
export declare function enabledRow(rows: readonly WheelOption[], start: number, step: number): number;
export declare function snapRow(rows: readonly WheelOption[], position: number, forward: boolean): number;
export declare function findPrefix(rows: readonly WheelOption[], start: number, text: string, locale?: string): number;
//# sourceMappingURL=choice-wheel.model.d.ts.map