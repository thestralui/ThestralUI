export declare const cardMoveHost: {
    ownerOf: (control: HTMLElement) => Document;
    observe(doc: Document, sync: () => void): () => void;
    announce(doc: Document): void;
    listenForCancel(doc: Document, cancel: () => void): () => void;
};
export declare function observeCommands(dispatch: (key: string, event: KeyboardEvent) => void): () => void;
//# sourceMappingURL=cardMoveHost.d.ts.map