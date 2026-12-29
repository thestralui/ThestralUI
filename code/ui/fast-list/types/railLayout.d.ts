type RailHost = ResizeObserverEntry['target'];
export declare function createCellObserver(first: HTMLDivElement, measure: (cell: object, height?: number) => void): ((cell: HTMLDivElement) => () => void) | undefined;
export declare function observeRail(node: RailHost, report: (offset: number, range: number) => void): () => void;
export declare function scrollRail(node: RailHost, pages: number, reduceMotion: boolean): void;
export declare function atScrollStart(node: {
    scrollTop: number;
}): boolean;
export {};
//# sourceMappingURL=railLayout.d.ts.map