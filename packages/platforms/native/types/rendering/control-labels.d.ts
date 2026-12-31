export declare function createControlLabels(): {
    dispose: () => void;
    register(id: string, text: string): () => void;
    subscribe(id: string, update: () => void): () => void;
    read(id: string): string | undefined;
};
//# sourceMappingURL=control-labels.d.ts.map