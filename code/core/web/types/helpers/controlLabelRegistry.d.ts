export declare function createControlLabels(): {
    register(id: string, text: string): () => void;
    subscribe(id: string, update: () => void): () => void;
    read(id: string): string | undefined;
};
export declare const controlLabels: {
    register(id: string, text: string): () => void;
    subscribe(id: string, update: () => void): () => void;
    read(id: string): string | undefined;
};
//# sourceMappingURL=controlLabelRegistry.d.ts.map