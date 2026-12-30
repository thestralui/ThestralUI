export type Icon = readonly (['path', {
    d: string;
}] | ['circle', {
    cx: string;
    cy: string;
    r: string;
}] | ['line', {
    x1: string;
    x2: string;
    y1: string;
    y2: string;
}] | [
    'rect',
    {
        x: string;
        y: string;
        width: string;
        height: string;
        rx: string;
        ry?: string;
    }
])[];
//# sourceMappingURL=icon.d.ts.map