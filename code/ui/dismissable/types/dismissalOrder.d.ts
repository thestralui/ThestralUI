declare const layers: unique symbol;
type LayerDocument = Document & {
    [layers]?: Set<number>;
};
export declare function nextDismissalOrder(): number;
export declare function registerDismissal(doc: LayerDocument, order: number): () => void;
export declare function ownsDismissal(doc: LayerDocument, order: number): boolean;
export {};
//# sourceMappingURL=dismissalOrder.d.ts.map