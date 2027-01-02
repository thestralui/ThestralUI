export type InkPoint = {
    x: number;
    y: number;
};
export type Stroke = readonly InkPoint[];
export type Signature = {
    kind: 'typed';
    name: string;
} | {
    kind: 'ink';
    strokes: readonly Stroke[];
};
export declare const maxStrokes = 128;
export declare const maxPoints = 16384;
export declare function sample(x: number, y: number): InkPoint;
export declare function simplify(points: Stroke): Stroke;
export declare function appendStroke(strokes: readonly Stroke[], points: Stroke): Signature | 'limit' | 'capture';
export declare function pathData(points: Stroke): string;
export declare function sameSignature(a: Signature | null, b: Signature | null): boolean;
//# sourceMappingURL=signature-pad.model.d.ts.map