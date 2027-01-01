export declare function fileLimit(multiple?: boolean, maxFiles?: number): number;
export declare function selectionError<T extends {
    name: string;
    bytes: number | null;
}>(assets: readonly T[], accepts: (asset: T) => boolean, limit: number, maxBytes?: number): {
    readonly code: 'count';
    readonly name?: undefined;
} | {
    readonly code: 'type';
    readonly name: string;
} | {
    readonly code: 'size';
    readonly name: string;
} | undefined;
//# sourceMappingURL=selection.model.d.ts.map