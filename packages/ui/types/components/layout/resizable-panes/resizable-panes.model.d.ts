export declare const handleSize = 48;
export declare function paneRange(size: number | undefined, first?: number, second?: number): {
    available: number | undefined;
    stacked: boolean;
    min: number;
    max: number;
    clamp(percent: number): number;
};
export declare function paneKey(key: string, horizontal: boolean, sign: number, value: number, step: number): number | undefined;
//# sourceMappingURL=resizable-panes.model.d.ts.map