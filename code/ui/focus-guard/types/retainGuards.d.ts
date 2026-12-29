declare const guardKey: unique symbol;
type GuardDocument = HTMLTemplateElement['ownerDocument'] & {
    [guardKey]?: {
        owners: number;
        dispose(): void;
    };
};
export declare function retainGuards(doc: GuardDocument): (() => void) | undefined;
export {};
//# sourceMappingURL=retainGuards.d.ts.map