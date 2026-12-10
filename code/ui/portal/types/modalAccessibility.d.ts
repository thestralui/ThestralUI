type Modal = {
    id: string;
    parent: string | null;
    zIndex: number;
};
export declare function setModalOwner(host: HTMLElement, owner: string): () => void;
export declare function registerModal(doc: Document, modal: Modal): () => void;
export {};
//# sourceMappingURL=modalAccessibility.d.ts.map