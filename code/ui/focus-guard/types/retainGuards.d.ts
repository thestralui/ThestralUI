declare const guardKey: unique symbol;
type GuardDocument = {
    body: ParentNode;
    createElement(tag: 'span'): HTMLSpanElement;
    [guardKey]?: {
        owners: number;
        dispose(): void;
    };
};
export declare function retainGuards(doc: GuardDocument, watch: (place: () => void) => {
    observe(target: ParentNode, options: {
        childList: true;
    }): void;
    disconnect(): void;
}): () => void;
export {};
//# sourceMappingURL=retainGuards.d.ts.map