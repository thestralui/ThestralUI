import type { chartModel } from './chart.model.js';
export type Series = ReturnType<typeof chartModel>;
export declare function project({ points, low, high }: Series, width: number, height: number, rtl: boolean, lineHeight: number): {
    x: (i: number) => number;
    y: (value: number) => number;
    bar: number;
    labels: {
        index: number;
        left: number;
        width: number;
    }[];
    baseline: number;
    vertices: string;
    nearest: (offset: number) => number;
};
//# sourceMappingURL=projection.model.d.ts.map