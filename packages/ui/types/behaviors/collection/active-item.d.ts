export type ActiveItem = {
    id: string;
    disabled?: boolean;
};
/** Track identity, even when filtering or reordering changes every offset. */
export declare function useActiveItem(items: readonly ActiveItem[], initial?: string, ancestor?: (id: string) => string | undefined): {
    id: string;
    index: number;
    activate: (i: number) => void;
    move(step: 1 | -1): void;
    first(): void;
    last(): void;
    chunk(step: 1 | -1): void;
};
//# sourceMappingURL=active-item.d.ts.map