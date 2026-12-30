export declare let controlLabels: {
    register(id: string, text: string): () => void;
    subscribe(id: string, update: () => void): () => void;
    read(id: string): string | undefined;
};
export declare function bindControlLabels(host: {
    controlLabels: typeof controlLabels;
}): void;
//# sourceMappingURL=control-labels.d.ts.map