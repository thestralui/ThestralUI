type TextField = HTMLInputElement | HTMLTextAreaElement;
export declare function isTextArea(host: TextField): boolean;
export declare function observeSelection(node: TextField, onSelectionChange: (event: {
    nativeEvent: {
        selection: {
            start: number;
            end: number;
        };
    };
}) => void): () => void;
export declare function applySelection(node: TextField | null, start: number | undefined, end: number | undefined): void;
export {};
//# sourceMappingURL=text-selection.d.ts.map