type ScrollHost = NonNullable<ParentNode['parentElement']>;
export declare function sheetScroll(node: ScrollHost): {
    enableScroll: () => void;
    disableScroll(): void;
    readonly offset: number;
    readonly maximum: number;
    update(offset: number): boolean;
    observe(start: (event: TouchEvent) => void, move: (event: TouchEvent) => void, end: () => void): () => void;
};
export {};
//# sourceMappingURL=sheetScrollHost.d.ts.map