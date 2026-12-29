type Host = NonNullable<React.ComponentRef<'div'>['parentElement']>;
export declare function sizeSelectList(list: Host, width: number): void;
export declare function arrowHeight(arrow: Host | null): number;
export declare function selectOverflow(list: Host): {
    above: number;
    below: number;
};
export declare function observeSelectPosition(reference: unknown, update: () => void): () => void;
export declare function revealSelectOption(host: Host | null | undefined): void;
export declare function clearSelectHeight(host: Host): void;
export declare function optionLayout(node: Host): {
    width: number;
    height: number;
    x: number;
    y: number;
};
export declare function observeSelectArrows(owner: Host, button: Host, update: () => void, release: () => void, getOverflowAncestors: (element: Host) => React.SyntheticEvent['target'][]): () => void;
export declare function selectListWidth(host: Host | null | undefined): number;
export declare function scrollSelectList(element: Host, pixelsToScroll: number, scrollUp: boolean): boolean;
export {};
//# sourceMappingURL=selectLayout.d.ts.map