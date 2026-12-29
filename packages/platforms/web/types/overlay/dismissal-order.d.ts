declare const sequence: unique symbol;
declare const layers: unique symbol;
type LayerDocument = Document & {
    [layers]?: Set<number>;
    [sequence]?: number;
};
export declare function nextDismissalOrder(owner?: LayerDocument | null): number;
export declare function registerDismissal(doc: LayerDocument, order: number): () => void;
export declare function ownsDismissal(doc: LayerDocument, order: number): boolean;
export {};
//# sourceMappingURL=dismissal-order.d.ts.map