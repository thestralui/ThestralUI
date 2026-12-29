export declare const cardMoveHost: {
    ownerOf: (control: React.ComponentRef<'span'>) => React.ComponentRef<'span'>['ownerDocument'];
    observe(doc: React.ComponentRef<'span'>['ownerDocument'], sync: () => void): () => void;
    announce(doc: React.ComponentRef<'span'>['ownerDocument']): void;
    listenForCancel(doc: React.ComponentRef<'span'>['ownerDocument'], cancel: () => void): () => void;
};
export declare function observeCommands(dispatch: (key: string, event: KeyboardEvent) => void): () => void;
//# sourceMappingURL=cardMoveHost.d.ts.map